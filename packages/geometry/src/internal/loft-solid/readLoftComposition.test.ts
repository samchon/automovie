import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import type { ILoftComposition } from "./ILoftComposition";
import { blendLoftReadings } from "./blendLoftReadings";
import { cutLoftReading } from "./cutLoftReading";
import { measureLoftGap } from "./measureLoftGap";
import { measureLoftRoom } from "./measureLoftRoom";
import { prepareLoftGapSkin } from "./prepareLoftGapSkin";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { readLoftComposition } from "./readLoftComposition";

/** Radius of every ball. */
const ROUND: number = 10;

/** A ball around a place on the plane x = 0. */
function ball(name: string, [, y, z]: AutoMovieVector3Tuple): ILoftComposition.IPart {
  const at = (up: number, wide: number, turn: number): AutoMovieVector3Tuple =>
    [wide * cosBinary64(turn), y + up, z + wide * sinBinary64(turn)];
  return {
    type: "part", name, frame: null, root: 0,
    solid: prepareLoftSolid({
      detail: 1.5, start: at(-ROUND, 0, 0), end: at(ROUND, 0, 0),
      rows: [1, 2, 3, 4, 5, 6, 7].map((i) => Array.from({ length: 16 }, (_, j) =>
        at(-ROUND * cosBinary64((Math.PI * i) / 8), ROUND * sinBinary64((Math.PI * i) / 8), (Math.PI * j) / 8))),
    }),
  };
}

/**
 * A ball with a hollow in its top, and a lid that is joined to its rim. A join rounds every wall it meets, so the
 * lid is joined before the hollow is cut, and laid over the hollow again without a round.
 */
const [BODY, CUT, LID]: AutoMovieVector3Tuple[] = [[0, 0, 0], [0, 0, 12], [0, 14, 10]] as AutoMovieVector3Tuple[];
const [EDGE, JOIN]: [number, number] = [0.4, 7];
const lid: ILoftComposition.IPart = ball("lid", LID!);
const joined: ILoftComposition = { type: "union", radius: JOIN, children: [ball("body", BODY!), lid] };
const covered: ILoftComposition = { type: "union", radius: 0, children: [
  { type: "difference", radius: EDGE, children: [joined, ball("cut", CUT!)] }, lid,
] };

const read = (tree: ILoftComposition, [x, y, z]: AutoMovieVector3Tuple): number => readLoftComposition(tree, x, y, z)!.distance;
/** Distance to the skin of a ball that is exactly round. */
const round = ([, cy, cz]: AutoMovieVector3Tuple, [, y, z]: AutoMovieVector3Tuple): number => hypotBinary64(y - cy, z - cz) - ROUND;
/** The place on the skin of the lid that lies this way from its middle. */
const onLid = (turn: number): AutoMovieVector3Tuple =>
  [0, LID![1] - ROUND * cosBinary64(turn), LID![2] - ROUND * sinBinary64(turn)];

test("a part that is laid over the hollow of a cut without a round stays where it is over the wall", () => {
  // Skin of the lid that hangs in the hollow, as near to its wall as the join is wide.
  for (const turn of [0.35, 0.45, 0.55]) {
    const place: AutoMovieVector3Tuple = onLid(turn);
    const wall: number = -round(CUT!, place);
    assert.ok(wall > 0 && wall < JOIN / 2 && wall - round(BODY!, place) > EDGE, `the wall lies ${wall} away`);
    assert.equal(read(covered, place), read(lid, place));
  }
});

test("a join of many children looks at each of them once and reads what a join of one after another does", () => {
  const places: AutoMovieVector3Tuple[] = [[0, 11, 0], [0, 0, 11], [0, -11, 0], [0, 0, -11]];
  let details: number = 0;
  const balls = places.map((place, i): ILoftComposition.IPart => {
    const source: ILoftComposition.IPart = ball(`${i}`, place);
    return { ...source, solid: { ...source.solid, get detail() { ++details; return source.solid.detail; } } };
  });
  const tree: ILoftComposition = { type: "union", radius: JOIN, children: balls };
  const held: ILoftComposition = { ...tree, room: measureLoftRoom(tree) };
  for (const [x, y, z] of [[0, 0, 0], [0.3, 0.2, -0.1], [2, 1, 0.5]] as const) {
    details = 0;
    const whole: ILoftComposition.IReading = readLoftComposition(held, x, y, z)!;
    assert.equal(details, balls.length);
    const readings = balls.map((one) => readLoftComposition(one, x, y, z)!);
    details = 0;
    const [first, ...others] = readings;
    const anew = others.reduce((result, other, i) => blendLoftReadings(result, other, JOIN, true, undefined, undefined,
      measureLoftGap(readings.slice(0, i + 1).map(prepareLoftGapSkin), prepareLoftGapSkin(other))), first!);
    // Control: skins that are prepared for each step are looked at again for each.
    assert.ok(details > 2 * balls.length, `${details}`);
    const plain = ({ parts, ...rest }: ILoftComposition.IReading): unknown =>
      ({ ...rest, parts: parts.map(({ part: { name }, weight, reading }) => ({ name, weight, reading })) });
    assert.deepEqual(plain(whole), plain(anew));
  }
});

test("the round of a join stays beside a hollow that is cut from it afterwards", () => {
  // The skins meet at an angle of 110 degrees here, 1 apart, so the join stands out of both by about 0.6.
  const place: AutoMovieVector3Tuple = onLid(1.266);
  assert.ok(round(CUT!, place) > EDGE && Math.abs(round(BODY!, place) - 1) < 0.1);
  assert.ok(read(covered, place) < read(lid, place) - 0.4);
});

test("a distant cut returns the base reading without cloning its parts list", () => {
  const basePart: ILoftComposition.IPart = ball("base", [0, 0, 0]);
  const cutter: ILoftComposition.IPart = ball("cutter", [0, 0, 26]);
  // Point near base surface at (0, 0, 10): base distance ~ 0, cutter distance ~ 6 (> 0.4 and > 2 * LOFT_ROOM * 1.5).
  const direct: ILoftComposition.IReading = readLoftComposition(basePart, 0, 0, 10)!;
  let partMaps: number = 0;
  const origParts = direct.parts;
  const trackedBase: ILoftComposition = {
    ...basePart,
    solid: {
      ...basePart.solid,
      get detail(): number {
        return basePart.solid.detail;
      },
    },
  };
  const cutResult: ILoftComposition.IReading = readLoftComposition(
    { type: "difference", radius: 0.4, children: [trackedBase, cutter] },
    0,
    0,
    10,
  )!;
  assert.equal(cutResult.distance, direct.distance);
  assert.equal(cutResult.hold, direct.hold);
  assert.equal(cutResult.fold, direct.fold);
  assert.equal(cutResult.parts.length, origParts.length);
  assert.equal(cutResult.parts[0]!.weight, 1);
  // Positive check directly on cutLoftReading: when cut is strictly out of blend and gap range,
  // reading is returned unchanged by reference (zero part cloning).
  const farCut: ILoftComposition.IReading = {
    distance: 6,
    hold: 1,
    fold: 0,
    parts: [{ part: cutter, weight: 1, reading: direct.parts[0]!.reading }],
  };
  const guardedBase: ILoftComposition.IReading = {
    ...direct,
    parts: new Proxy(direct.parts, {
      get(target, key, receiver): unknown {
        if (key === "map") ++partMaps;
        return Reflect.get(target, key, receiver);
      },
    }),
  };
  const out: ILoftComposition.IReading = cutLoftReading(guardedBase, farCut, 0.4);
  assert.equal(out, guardedBase);
  assert.equal(partMaps, 0);
});
