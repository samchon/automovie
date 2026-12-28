import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { composedTurn } from "../part-templates/composedTurn";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { torusPiece } from "../stand-forms/torusPiece";
import { turnAlong } from "../string-forms/turnAlong";
import { WIND_BUILD } from "../wind-instrument/WIND_BUILD";
import { WIND_DRESS } from "../wind-instrument/WIND_DRESS";
import { drawFlare } from "../wind-instrument/drawFlare";
import type { IRodFrame } from "./IRodFrame";
import { axisTurn } from "./axisTurn";
import { bellPiece } from "./bellPiece";
import { bowPiece } from "./bowPiece";
import { hungKey } from "./hungKey";
import { mergedKeys } from "./mergedKeys";

type Measure = IObjectPart.Measure;

const { plus, less, times, over, root } = MEASURE;

/**
 * Brass, whose walls, keys and tone holes are declared thicker than they are, kg/m³. With this
 * density the reference saxophone has its reference mass.
 */
const BRASS = { matter: "steel", kgPerM3: 2792} as const;

const EBONITE = { matter: "plastic", kgPerM3: MATERIAL_DENSITIES.hardRubber } as const;

const FRONT: Side = [0, 1];
const BACK: Side = [0, -1];
const LEFT: Side = [1, 0];
const RIGHT: Side = [-1, 0];

const FINGERS = [
  "leftKey1",
  "leftKey2",
  "leftKey3",
  "rightKey1",
  "rightKey2",
  "rightKey3",
] as const;

/**
 * The keys round the body's sides and back, each row on a rod of its own. The pads lie beside the
 * rod: to the left of one who looks at it from outside where its rod runs up, else to the right.
 */
const SIDE_ROWS = [
  { id: "leftThumb", side: BACK, way: -1, keys: ["leftThumbKey"] },
  { id: "leftPalm", side: LEFT, way: -1, keys: ["leftPalmKey1", "leftPalmKey2", "leftPalmKey3"] },
  {
    id: "rightSide",
    side: RIGHT,
    way: 1,
    keys: ["rightSideKey1", "rightSideKey2", "rightSideKey3"],
  },
  {
    id: "leftLittle",
    side: LEFT,
    way: 1,
    keys: ["leftLittleKey1", "leftLittleKey2", "leftLittleKey3", "leftLittleKey4"],
  },
  { id: "rightLittle", side: RIGHT, way: -1, keys: ["rightLittleKey1", "rightLittleKey2"] },
] as const;

/**
 * A saxophone standing upright facing `+Z`: the body widens downward, the bow turns it back up into
 * the bell at `+Z`, and the neck bends back to the player at `-Z`.
 *
 * The keys stand open on the body's front above the bell, and each turns down on the rod beside
 * them onto its tone hole. The keys of the left thumb, the hands' sides and the little fingers are
 * touches without their pads. Every rod leans with the wall as the body narrows.
 */
export function declareSaxophonePart(
  params: AutoMovieArchetypeWindInstrument.IPartParams<"saxophone">,
  reference: (typeof AutoMovieArchetypeWindInstrument.REFERENCE)["saxophone"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { bodyLength, bodyDiameter, neckDiameter, neckLength } = size;
  const { bellDiameter, bellLength, keyDiameter, keyTravel } = size;
  const { bore, bell, brace, neck, mouthpiece, strap, key, keys, pad, posts, sideKeys, sidePosts } = {
    ...WIND_BUILD.saxophone,
    ...params.build,
  };
  const necks = (share: number): Measure => times(share, neckDiameter);
  const pads = (share: number): Measure => times(share, keyDiameter);

  const bowRadius: Measure = times(0.25, plus(bodyDiameter, bellDiameter));
  const bellZ: Measure = times(2, bowRadius);
  const bodyY: Measure = plus(bowRadius, times(0.5, bodyDiameter));
  const up = (share: Measure): Measure => plus(bodyY, times(share, bodyLength));
  const bend: Measure = times(neck.bend, neckLength);
  const neckTop: Measure = plus(up(1), bend);

  /** How much the body's radius falls for each metre up. */
  const taper: Measure = over(times(0.5, less(bodyDiameter, neckDiameter)), bodyLength);
  const slant: Measure = root(plus(1, times(taper, taper)));
  /** A place this far out of the body's wall and to its side, at a share of its height. */
  const wall = (
    share: Measure,
    [x, z]: Side,
    out: Measure = 0,
    aside: Measure = 0,
  ): IObjectPart.Point => {
    const radius: Measure = plus(
      times(0.5, plus(times(less(1, share), bodyDiameter), times(share, neckDiameter))),
      out,
    );
    return [plus(times(x, radius), times(z, aside)), up(share), less(times(z, radius), times(x, aside))];
  };
  /** The frame of a rod up (1) or down (-1) one side of the body. */
  const rodFrame = ([x, z]: Side, way: 1 | -1): IRodFrame => {
    const lean = turnAlong([times(-x, taper), 1, times(-z, taper)]).turn;
    const unit = (value: Measure): Measure => over(value, slant);
    return {
      out: [unit(x), unit(taper), unit(z)],
      along: [unit(times(-x * way, taper)), unit(way), unit(times(-z * way, taper))],
      // Upright crossed with a side of the body.
      across: [-z * way, 0, x * way],
      turn: composedTurn(lean, axisTurn([x, 0, z], [0, way, 0])),
    };
  };

  const hung = {
    build: key,
    diameter: keyDiameter,
    thickness: pads(pad.thickness),
    travel: keyTravel,
    drop: pads(pad.drop),
    matter: BRASS,
    contact: "toRod",
  } as const;
  const rodOut: Measure = pads(pad.out);
  const frontRod = (share: number): IObjectPart.Point => wall(share, FRONT, rodOut, pads(key.reach));
  const front = Object.fromEntries(
    FINGERS.map((id) => [
      id,
      hungKey({
        ...hung,
        id,
        rod: rodFrame(FRONT, 1),
        at: frontRod(keys[id]),
        hole: pads(pad.depth),
      }),
    ]),
  ) as Record<(typeof FINGERS)[number], ReturnType<typeof hungKey>>;
  const all = mergedKeys([
    ...Object.values(front),
    ...SIDE_ROWS.flatMap(({ side, way, keys: row }) =>
      row.map((id) =>
        hungKey({
          ...hung,
          id,
          rod: rodFrame(side, way),
          at: wall(sideKeys[id], side, rodOut),
        }),
      ),
    ),
  ]);

  const rodRadius: Measure = pads(key.rod / 2);
  /** What is rooted in the wall ends half as deep as it is thick at its thinnest. */
  const rooted: Measure = necks(-0.25 * (1 - bore));
  const post = (share: number, side: Side, to: IObjectPart.Point): IObjectPart.IPiece =>
    rodBetween(pads(posts.width / 2), wall(share, side, rooted), to, BRASS);
  const rods: Record<string, IObjectPart.IPiece> = {
    keyRod: rodBetween(rodRadius, frontRod(posts.at[0]), frontRod(posts.at[2]), BRASS),
  };
  for (const [index, share] of posts.at.entries())
    rods[`keyPost${index}`] = post(share, FRONT, frontRod(share));
  for (const { id, side } of SIDE_ROWS) {
    const [low, high] = sidePosts[id];
    rods[`${id}Rod`] = rodBetween(rodRadius, wall(low, side, rodOut), wall(high, side, rodOut), BRASS);
    rods[`${id}Post0`] = post(low, side, wall(low, side, rodOut));
    rods[`${id}Post1`] = post(high, side, wall(high, side, rodOut));
  }

  const bodyWall = [
    { y: 0, radius: times(0.5, bodyDiameter), bore: times(0.5 * bore, bodyDiameter) },
    { y: bodyLength, radius: necks(0.5), bore: necks(0.5 * bore) },
  ] as const;
  const braceUp: Measure = times(brace.at, bellLength);
  const collar: Measure = necks(neck.collar.length);
  const straight: Measure = less(neckLength, bend);
  const lips: Measure = times(-(1 + mouthpiece.length), neckLength);
  const ring: IObjectPart.Point = wall(strap.at, BACK, necks(strap.radius));
  /** The open keys of a hand, as one row under three fingers. */
  const fingers = (middle: keyof typeof front, first: number, last: number): IObjectPart.ISite => ({
    at: front[middle].open,
    turn: OBJECT_TURNS.Y_TO_POS_Z,
    surface: {
      type: "rectangle",
      width: keyDiameter,
      depth: plus(times(Math.abs(first - last), bodyLength), keyDiameter),
    },
    matter: "steel",
  });
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        body: {
          ...turnedPiece(bodyWall, { ...BRASS, at: [0, bodyY, 0] }),
          drawing: drawFlare<string>(
            bodyWall.map((row) => ({ y: row.y, outer: row.radius, inner: row.bore })),
            { rim: "cut", banded: true },
          ),
        },
        bow: bowPiece(
          // An even count of straight lengths puts one corner at the lowest place, on the floor.
          { radius: bowRadius, tube: times(0.5, bodyDiameter), bore, half: true, segments: 12 },
          { ...BRASS, at: [0, bodyY, 0], turn: axisTurn([0, 0, 1], [-1, 0, 0]) },
        ),
        bell: bellPiece(
          {
            foot: times(0.5, bodyDiameter),
            rim: times(0.5, bellDiameter),
            length: bellLength,
            wall: times(0.5 * (1 - bore), bodyDiameter),
            flare: bell,
          },
          { ...BRASS, at: [0, bodyY, bellZ], rim: "band", banded: true },
        ),
        // From the body's wall to the middle of the bell's.
        bellBrace: rodBetween(
          necks(brace.width / 2),
          wall(over(braceUp, bodyLength), FRONT, rooted),
          [0, plus(bodyY, braceUp), less(bellZ, times(0.25 * (1 + bore), bodyDiameter))],
          BRASS,
        ),
        neckCollar: rodPiece(necks(neck.collar.width / 2), collar, {
          ...BRASS,
          bore: necks(0.5),
          at: [0, plus(up(1), necks(-neck.collar.over), times(0.5, collar)), 0],
        }),
        neckBend: bowPiece(
          { radius: bend, tube: necks(0.5), bore, half: false },
          { ...BRASS, at: [0, up(1), 0], turn: axisTurn([0, 0, -1], [-1, 0, 0]) },
        ),
        neck: rodPiece(necks(0.5), straight, {
          ...BRASS,
          bore: necks(0.5 * bore),
          at: [0, neckTop, times(-1, plus(bend, times(0.5, straight)))],
          turn: OBJECT_TURNS.Y_TO_NEG_Z,
        }),
        mouthpiece: turnedPiece(
          [
            { y: 0, radius: necks(mouthpiece.width / 2) },
            { y: times(mouthpiece.shoulder, neckLength), radius: necks(mouthpiece.width / 2) },
            { y: times(mouthpiece.length, neckLength), radius: necks(mouthpiece.tip / 2) },
          ],
          { ...EBONITE, at: [0, neckTop, times(-1, neckLength)], turn: OBJECT_TURNS.Y_TO_NEG_Z },
        ),
        strapRing: torusPiece(necks(strap.radius), necks(strap.wire), {
          ...BRASS,
          at: ring,
          turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL,
        }),
        ...all.pieces,
        ...rods,
      },
      WIND_DRESS.saxophone,
    ),
    moves: all.moves,
    sites: {
      mouthpiece: {
        at: [0, neckTop, lips],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "plastic",
      },
      neckStrapRing: {
        at: ring,
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "steel",
      },
      leftKeys: fingers("leftKey2", keys.leftKey1, keys.leftKey3),
      rightKeys: fingers("rightKey2", keys.rightKey1, keys.rightKey3),
      ...all.sites,
      // The sound leaves here.
      bell: {
        at: [0, plus(bodyY, bellLength), bellZ],
        surface: { type: "round", radius: times(0.5, bellDiameter) },
      },
    },
  });
}

/** A way out of the body along `X` and `Z`, one long. */
type Side = readonly [x: -1 | 0 | 1, z: -1 | 0 | 1];
