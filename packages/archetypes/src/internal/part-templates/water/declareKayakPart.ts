import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeKayak } from "../../../models/vehicles/water/AutoMovieArchetypeKayak";
import { product } from "../mechanism/product";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartMember } from "../mechanism/IPartMember";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { seatContact } from "../mechanism/seatContact";
import { sized } from "../mechanism/sized";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { hullWall } from "./hullWall";
import { slabAlong } from "./slabAlong";

/** The seat's width and the distance between the feet, of the beam, until they are stated. */
const FLAT = { seatWidth: 0.51, footSpacing: 0.325 } as const;

/** How far beside the keel the rails of the footbraces run, of the beam. An estimate. */
const RAIL: number = 0.34;

/** Declare a kayak on its waterline with its bow toward `+Z` and footbraces that slide on rails. */
export function declareKayakPart(params: AutoMovieArchetypeKayak.IPartParams = {}): IAutoMoviePartAssembly {
  const { build, drawings, ...stated } = params;
  const { aft, back, bow, brace, cockpit, fore, section, stern } = { ...AutoMovieArchetypeKayak.BUILD, ...build };
  const { beam } = sized<"beam">(middled(AutoMovieArchetypeKayak.BANDS), { beam: stated.beam });
  const size = sized<AutoMovieArchetypeKayak.Dimension>(
    {
      ...AutoMovieArchetypeKayak.REFERENCE,
      ...middled(AutoMovieArchetypeKayak.BANDS),
      seatWidth: times(FLAT.seatWidth, beam),
      footSpacing: times(FLAT.footSpacing, beam),
    },
    stated,
  );
  const { wall, coaming, seatWidth, seatDepth, footAhead, footTravel } = size;
  const bottom: PartMeasure = times(-1, size.draft);
  const rim: PartMeasure = minus(size.depth, size.draft);
  const under: PartMeasure = minus(rim, wall);
  const opening: PartMeasure = times(0.5, size.cockpitWidth);
  const end = (share: PartMeasure): PartMeasure => product(times(0.5, share), size.length);
  const middle = (share: PartMeasure): PartMeasure => product(times(0.5, share), size.cockpitLength);
  const stations: readonly (readonly [
    z: PartMeasure,
    half: PartMeasure,
    keel: PartMeasure,
    open: PartMeasure,
  ])[] = [
    [end(-1), stern.half, minus(rim, stern.high), 0],
    [end(times(-1, aft.along)), times(aft.half, beam), times(aft.keel, bottom), 0],
    [middle(-1), times(cockpit.aft, beam), bottom, 0],
    [middle(times(-1, cockpit.straight)), times(0.5, beam), bottom, opening],
    [middle(cockpit.straight), times(0.5, beam), bottom, opening],
    [middle(1), times(cockpit.fore, beam), bottom, 0],
    [end(fore.along), times(fore.half, beam), times(fore.keel, bottom), 0],
    [end(1), bow.half, minus(rim, bow.high), 0],
  ];
  const deck = (side: -1 | 1) =>
    slabAlong(
      "polyethylene",
      stations.map(([z, half, , open]) => ({
        z,
        x: [product(product(times(side, section.rim), section.inner), half), times(side, open)] as const,
        y: [under, rim] as const,
      })),
    );
  const seat: PartMeasure = plus(bottom, size.seatHeight);
  const hind: PartMeasure = minus(times(-1, size.seatAstern), times(0.5, seatDepth));
  const backHeight: PartMeasure = plus(size.backHeight, back.sunk);
  const level: PartMeasure = plus(bottom, size.footHeight);
  const track: PartMeasure = times(RAIL, beam);
  const reach: PartMeasure = plus(footTravel, brace.spare);
  const footbrace = (name: "left" | "right", side: -1 | 1): IPartMember => {
    const x: PartMeasure = product(times(0.5, side), size.footSpacing);
    const at: PartPoint = [x, level, footAhead];
    return {
      joint: {
        type: "slide",
        at: [times(side, track), level, footAhead],
        turn: facing("+z"),
        range: [times(-1, footTravel), footTravel],
        home: 0,
      },
      solids: {
        plate: {
          ...boxSolid("polyethylene", [size.plateWidth, brace.thick, size.plateHeight], at, {
            ...BY_VOLUME,
            turn: tilted("x", times(-1, size.plateTilt)),
          }),
          sites: {
            [`${name}Foot`]: padContact(
              [size.plateHeight, size.plateWidth],
              [0, times(0.5, brace.thick), 0],
              facing("+y", "+z"),
            ),
          },
        },
        arm: barSolid(
          "polyethylene",
          [times(0.5, brace.rail), 0],
          at,
          [times(side, track), level, footAhead],
          BY_VOLUME,
        ),
      },
    };
  };
  const rail = (side: -1 | 1) =>
    barSolid(
      "polyethylene",
      [times(0.5, brace.rail), 0],
      [times(side, track), level, minus(footAhead, reach)],
      [times(side, track), level, plus(footAhead, reach)],
      BY_VOLUME,
    );
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          side: hullWall(
            "polyethylene",
            stations.map(([z, half, keel]) => {
              const inside: PartMeasure = times(section.inner, half);
              const chine: PartMeasure = times(section.chine, plus(keel, rim));
              return {
                z,
                outer: [
                  [times(section.rim, half), rim],
                  [half, chine],
                  [times(section.flat, half), keel],
                ],
                inner: [
                  [times(section.rim, inside), rim],
                  [inside, plus(chine, wall)],
                  [times(section.flat, inside), plus(keel, wall)],
                ],
              };
            }),
          ),
          leftDeck: deck(1),
          rightDeck: deck(-1),
          coaming: {
            ...BY_VOLUME,
            material: "polyethylene",
            at: [0, 0, 0],
            shape: {
              type: "path",
              radius: times(0.5, coaming),
              closed: true,
              points: [
                { x: 0, y: rim, z: middle(-1) },
                { x: opening, y: rim, z: middle(times(-1, cockpit.straight)) },
                { x: opening, y: rim, z: middle(cockpit.straight) },
                { x: 0, y: rim, z: middle(1) },
                { x: times(-1, opening), y: rim, z: middle(cockpit.straight) },
                { x: times(-1, opening), y: rim, z: middle(times(-1, cockpit.straight)) },
              ],
            },
          },
          seatPan: blockSolid(
            "polyethylene",
            [times(-0.5, seatWidth), plus(bottom, wall), hind],
            [times(0.5, seatWidth), seat, plus(hind, seatDepth)],
            BY_VOLUME,
          ),
          // Its foot is set into the hind edge of the seat.
          seatBack: {
            ...boxSolid(
              "polyethylene",
              [times(back.wide, seatWidth), backHeight, back.thick],
              [0, minus(seat, back.sunk), minus(times(-1, size.seatAstern), times(back.behind, seatDepth))],
              { ...BY_VOLUME, turn: tilted("x", times(-1, back.recline)) },
            ),
            origin: [0, times(-0.5, backHeight), 0],
          },
          leftFootRail: rail(1),
          rightFootRail: rail(-1),
        },
        sites: {
          seat: seatContact([seatWidth, seatDepth], [0, seat, plus(hind, seatDepth)]),
        },
      },
      leftFootSlide: footbrace("left", 1),
      rightFootSlide: footbrace("right", -1),
    },
    pairs: [
      ["leftFootSlide", "rightFootSlide"],
      ["leftFoot", "rightFoot"],
    ],
    totalKg: size.mass,
    drawings,
  });
}
