import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { WIND_BUILD } from "../wind-instrument/WIND_BUILD";
import { WIND_DRESS } from "../wind-instrument/WIND_DRESS";
import type { IRodFrame } from "./IRodFrame";
import { hungKey } from "./hungKey";
import { keyOpening } from "./keyOpening";
import { mergedKeys } from "./mergedKeys";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Plated nickel silver, whose tube, rings and tone holes are declared thicker than they are, kg/m³.
 * With this density the reference flute has its reference mass.
 */
const PLATED = { matter: "steel", kgPerM3: 6384} as const;

/** The keys on the tube's top, and whether each closes a tone hole under it. */
const ROWS = [
  ["leftKey1", true],
  ["leftKey2", true],
  ["leftKey3", true],
  ["leftLittleKey1", false],
  ["rightKey1", true],
  ["rightTrillKey1", false],
  ["rightKey2", true],
  ["rightTrillKey2", false],
  ["rightKey3", true],
  ["rightLittleKey1", false],
  ["rightLittleKey2", false],
  ["rightLittleKey3", false],
] as const;

/** The rods run toward the foot, those of the fingers over the tube and the thumb's before it. */
const FINGERS: IRodFrame = {
  out: [0, 1, 0],
  along: [-1, 0, 0],
  across: [0, 0, 1],
};
const THUMB: IRodFrame = {
  out: [0, 0, -1],
  along: [-1, 0, 0],
  across: [0, 1, 0],
};

/**
 * A transverse flute lying along `X` on its joint rings, keys up, its blowing hole near the `+X`
 * end, the player's left.
 *
 * The keys stand open and each turns down on its hand's rod onto its tone hole. The trill keys and
 * the little fingers' are touches on the same rods, without their pads. The left thumb's key hangs
 * on the player's side.
 */
export function declareFlutePart(
  params: AutoMovieArchetypeWindInstrument.IPartParams<"flute">,
  reference: (typeof AutoMovieArchetypeWindInstrument.REFERENCE)["flute"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { length, diameter, keyDiameter, keyTravel } = size;
  const { bore, ring, lip, key, keys, pad, posts, rods, thumb } = {
    ...WIND_BUILD.flute,
    ...params.build,
  };
  const along = (share: Measure): Measure => times(share, length);
  const wide = (share: Measure): Measure => times(share, diameter);
  // It lies on its rings.
  const axisY: Measure = wide(times(0.5, ring.width));
  const top: Measure = wide(plus(times(0.5, ring.width), 0.5));
  const flat = { ...PLATED, turn: OBJECT_TURNS.Y_TO_POS_X_ROLL };
  const ringed = (at: number, radius: Measure, hole?: Measure): IObjectPart.IPiece =>
    rodPiece(radius, along(ring.length), {
      ...flat,
      at: [plus(along(at), along(times(0.5, ring.length))), axisY, 0],
      bore: hole,
    });
  const lipAt = (height: Measure): IObjectPart.Point => [
    along(lip.at),
    plus(top, times(0.5, height)),
    0,
  ];

  const rodAt = (share: number): IObjectPart.Point => [
    along(share),
    plus(top, wide(posts.over)),
    times(times(-1, key.reach), keyDiameter),
  ];
  const thumbRodAt = (share: number): IObjectPart.Point => [
    along(share),
    less(axisY, times(times(key.reach, thumb.width), keyDiameter)),
    wide(less(-0.5, posts.over)),
  ];
  const hung = {
    build: key,
    thickness: wide(pad.thickness),
    drop: wide(less(posts.over, pad.rim)),
    matter: PLATED,
    contact: "againstRod",
  } as const;
  const fingersOpen = keyOpening("fingerPads", keyDiameter, key.reach, hung.drop, keyTravel);
  const thumbWidth = times(thumb.width, keyDiameter);
  const thumbOpen = keyOpening("thumbPad", thumbWidth, key.reach, hung.drop, keyTravel);
  const row = Object.fromEntries(
    ROWS.map(([id, covers]) => [
      id,
      hungKey({
        ...hung,
        swing: fingersOpen,
        id,
        rod: FINGERS,
        at: rodAt(keys[id]),
        diameter: keyDiameter,
        hole: covers ? wide(pad.depth) : undefined,
      }),
    ]),
  ) as Record<(typeof ROWS)[number][0], ReturnType<typeof hungKey>>;
  const all = mergedKeys([
    ...Object.values(row),
    hungKey({
      ...hung,
      id: "leftThumbKey",
      swing: thumbOpen,
      rod: THUMB,
      at: thumbRodAt(thumb.at),
      diameter: thumbWidth,
      hole: wide(pad.depth),
    }),
  ]);

  /** A rod between two posts that stand on the tube. */
  const held = (
    id: string,
    [from, to]: readonly [number, number],
    at: (share: number) => IObjectPart.Point,
    foot: readonly [Measure, Measure],
    radius: Measure,
  ): Record<string, IObjectPart.IPiece> => ({
    [id]: rodBetween(radius, at(from), at(to), PLATED),
    [`${id}Post0`]: rodBetween(radius, [along(from), ...foot], at(from), PLATED),
    [`${id}Post1`]: rodBetween(radius, [along(to), ...foot], at(to), PLATED),
  });
  const rodRadius: Measure = times(times(0.5, key.rod), keyDiameter);
  const onTop = [plus(axisY, wide(posts.up)), wide(times(-1, posts.beside))] as const;
  const before = [less(axisY, wide(posts.beside)), wide(times(-1, posts.up))] as const;
  /** The open keys of a hand, as one row under three fingers. */
  const fingers = (middle: keyof typeof row, first: number, last: number): IObjectPart.ISite => ({
    at: row[middle].open,
    surface: {
      type: "rectangle",
      width: plus(along(MEASURE.most(less(first, last), less(last, first))), keyDiameter),
      depth: keyDiameter,
    },
    matter: "steel",
  });
  const instrument = declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        tube: rodPiece(wide(0.5), length, { ...flat, at: [0, axisY, 0], bore: wide(times(0.5, bore)) }),
        headRing: ringed(ring.head, wide(times(0.5, ring.width)), wide(0.5)),
        footRing: ringed(ring.foot, wide(times(0.5, ring.width)), wide(0.5)),
        crown: ringed(ring.crown, wide(times(0.5, ring.width)), wide(0.5)),
        stopper: ringed(ring.crown, wide(times(0.5, bore))),
        lipPlate: rodPiece(wide(times(0.5, lip.width)), wide(lip.height), {
          ...PLATED,
          at: lipAt(wide(lip.height)),
          bore: wide(times(0.5, lip.hole)),
        }),
        // The dark of the blowing hole.
        embouchureHole: rodPiece(wide(times(0.5, lip.hole)), wide(lip.depth), {
          matter: "rubber",
          drawn: true,
          at: lipAt(wide(lip.depth)),
        }),
        ...all.pieces,
        ...held("leftKeyRod", rods.left, rodAt, onTop, rodRadius),
        ...held("rightKeyRod", rods.right, rodAt, onTop, rodRadius),
        ...held("leftThumbKeyRod", thumb.rod, thumbRodAt, before, times(thumb.width, rodRadius)),
      },
      WIND_DRESS.flute,
    ),
    moves: all.moves,
    sites: {
      embouchure: {
        at: [along(lip.at), plus(top, wide(lip.height)), 0],
        surface: { type: "round", radius: wide(times(0.5, lip.hole)) },
        matter: "steel",
      },
      leftKeyRow: fingers("leftKey2", keys.leftKey1, keys.leftKey3),
      rightKeyRow: fingers("rightKey2", keys.rightKey1, keys.rightKey3),
      ...all.sites,
    },
  });
  return fingersOpen.bind(thumbOpen.bind(instrument));
}
