import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDoubleScull } from "../../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { product } from "../mechanism/product";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { barSolid } from "../mechanism/barSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { leaning } from "../mechanism/leaning";
import { least } from "../mechanism/least";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { seatContact } from "../mechanism/seatContact";
import { tapering } from "../mechanism/tapering";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { turning } from "../mechanism/turning";
import { hullWall } from "./hullWall";
import { slabAlong } from "./slabAlong";

/** One cross-section of the shell: its place, its half width and the heights of its chine and bottom. */
type Section = readonly [z: PartMeasure, half: PartMeasure, chine: PartMeasure, keel: PartMeasure];

const MATERIAL = "epoxyGlassFibre";

/**
 * Declare the shell of a double scull with its decks, its fin and riggers and the place of each
 * rower: a seat that slides toward the bow and two footplates astern of it.
 */
export function declareScullShellPart(
  { cockpit, aft, fore, post, section, fin, place, rigger }: AutoMovieArchetypeDoubleScull.IBuild,
  size: Readonly<Record<AutoMovieArchetypeDoubleScull.Dimension, PartMeasure>>,
  totalKg: PartMeasure,
  drawings: AutoMovieArchetypeDoubleScull.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const { length, beam, rim, wall, seatHeight, seatDepth, slideTravel } = size;
  const bottom: PartMeasure = times(-1, size.draft);
  const side: PartMeasure = times(0.5, beam);
  const middle = (way: -1 | 1): Section => [product(times(way, cockpit), length), side, 0, bottom];
  const quarter = (way: -1 | 1, { along, half, keel }: AutoMovieArchetypeDoubleScull.IQuarter): Section => [
    product(times(way, along), length),
    times(half, beam),
    0,
    times(keel, bottom),
  ];
  const stem = (way: -1 | 1): Section => [
    product(times(0.5, way), length),
    post.half,
    times(post.chine, rim),
    times(post.keel, rim),
  ];
  const stern: readonly Section[] = [stem(-1), quarter(-1, aft), middle(-1)];
  const bow: readonly Section[] = [middle(1), quarter(1, fore), stem(1)];
  const deck = (ends: readonly Section[]): IPartSolid =>
    slabAlong(
      MATERIAL,
      ends.map(([z, half]) => ({ z, x: [times(-1, half), half], y: [minus(rim, wall), rim] })),
    );
  /** Half the width between the inner faces of the open cockpit at a height. */
  const room = (height: PartMeasure): PartMeasure => {
    const chine: PartMeasure = times(section.inner, side);
    return least(
      tapering(height, [wall, chine], [rim, times(section.rim, chine)]),
      tapering(height, [plus(bottom, wall), times(section.flat, chine)], [wall, chine]),
    );
  };
  const solids: Record<string, IPartSolid> = {
    shell: hullWall(
      MATERIAL,
      [...stern, ...bow].map(([z, half, chine, keel]) => ({
        z,
        outer: [
          [times(section.rim, half), rim],
          [half, chine],
          [times(section.flat, half), keel],
        ],
        inner: [
          [product(product(section.inner, section.rim), half), rim],
          [times(section.inner, half), plus(chine, wall)],
          [product(product(section.inner, section.flat), half), plus(keel, wall)],
        ],
      })),
    ),
    aftDeck: deck(stern),
    foreDeck: deck(bow),
    // Under the bottom where that begins to rise aft.
    fin: boxSolid(
      MATERIAL,
      [fin, size.finDepth, size.finLength],
      [
        0,
        minus(bottom, times(0.5, size.finDepth)),
        plus(product(times(-1, cockpit), length), times(0.5, size.finLength)),
      ],
      BY_VOLUME,
    ),
  };
  const sites: Record<string, IPartContact> = {};
  const slides: Record<string, IPartMember> = {};
  const railTop: PartMeasure = minus(seatHeight, place.seat);
  const railUnder: PartMeasure = minus(railTop, place.railHigh);
  const run: PartMeasure = plus(slideTravel, seatDepth);
  const thick = leaning(times(0.5, place.plate), size.plateTilt);
  const slope = leaning(times(0.5, size.plateDepth), size.plateTilt);
  const low: PartMeasure = plus(seatHeight, size.workHeight);
  for (const [station, at] of [
    ["bow", size.bowAhead],
    ["stroke", times(-1, size.strokeAstern)],
  ] as const) {
    const hind: PartMeasure = minus(at, times(0.5, seatDepth));
    const heel: PartMeasure = minus(seatHeight, size.heelDrop);
    const heelAt: PartMeasure = minus(at, size.heelAstern);
    const under: PartMeasure = minus(railUnder, wall);
    solids[`${station}Rail`] = boxSolid(
      "aluminium",
      [place.railWide, place.railHigh, run],
      [0, 0, 0],
      {
        ...BY_VOLUME,
        copies: Object.fromEntries(
          ([["left", -0.5], ["right", 0.5]] as const).map(([name, share]) => [
            name,
            [
              product(share, place.railsApart),
              plus(railUnder, times(0.5, place.railHigh)),
              plus(hind, times(0.5, run)),
            ],
          ]),
        ),
      },
    );
    solids[`${station}Board`] = slabAlong(
      MATERIAL,
      [hind, plus(hind, run)].map((z) => ({
        z,
        x: [times(-1, room(under)), room(under)],
        y: [under, railUnder],
      })),
    );
    // Behind the middle of both footplates, from side to side.
    const barHeight: PartMeasure = plus(heel, slope.aside, times(-2, thick.up));
    const barAt: PartMeasure = minus(heelAt, slope.up, times(2, thick.aside));
    solids[`${station}FootBar`] = barSolid(
      MATERIAL,
      [times(0.5, place.bar), 0],
      [times(-1, room(barHeight)), barHeight, barAt],
      [room(barHeight), barHeight, barAt],
      BY_VOLUME,
    );
    for (const [name, sign] of [["Left", -1], ["Right", 1]] as const) {
      const x: PartMeasure = product(times(0.5, sign), size.plateSpacing);
      solids[`${station}${name}Footplate`] = boxSolid(
        MATERIAL,
        [size.plateWidth, place.plate, size.plateDepth],
        [x, plus(heel, slope.aside, times(-1, thick.up)), minus(heelAt, slope.up, thick.aside)],
        { ...BY_VOLUME, turn: tilted("x", size.plateTilt) },
      );
      // The toes point up the plate, toward the stern.
      sites[`${station}${name}Foot`] = padContact(
        [size.plateDepth, size.plateWidth],
        [x, plus(heel, slope.aside), minus(heelAt, slope.up)],
        turning("x", size.plateTilt, facing("+y", "-z")),
      );
      // Two stays from the middle of the gunwale meet at the shank of the lock.
      const lock: PartMeasure = sign < 0 ? plus(low, size.workStep) : low;
      for (const [stay, ahead] of [["ForeStay", rigger.fore], ["HindStay", times(-1, rigger.aft)]] as const)
        solids[`${station}${name}${stay}`] = barSolid(
          "aluminium",
          [times(0.5, rigger.thick), 0],
          [product(product(product(times(0.25, sign), section.rim), plus(1, section.inner)), beam), rim, plus(at, ahead)],
          [product(times(0.5, sign), size.span), minus(lock, rigger.under), minus(at, size.lockAstern)],
          BY_VOLUME,
        );
    }
    slides[`${station}Slide`] = {
      joint: {
        type: "slide",
        at: [0, railTop, at],
        turn: facing("+z"),
        range: [0, slideTravel],
        home: 0,
      },
      solids: {
        seat: boxSolid(
          MATERIAL,
          [size.seatWidth, place.seat, seatDepth],
          [0, minus(seatHeight, times(0.5, place.seat)), at],
          BY_VOLUME,
        ),
      },
      sites: {
        [`${station}Seat`]: seatContact(
          [size.seatWidth, seatDepth],
          [0, seatHeight, hind],
          facing("+y", "-x"),
        ),
      },
    };
  }
  return declareMechanismPart({
    members: { body: { solids, sites }, ...slides },
    pairs: [
      ["bowLeftFoot", "bowRightFoot"],
      ["strokeLeftFoot", "strokeRightFoot"],
    ],
    totalKg,
    drawings,
  });
}
