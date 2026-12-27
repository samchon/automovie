import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanTestBody } from "../../test/skin-rig/IHumanTestBody";
import type { IHumanTestHip } from "../../test/skin-rig/IHumanTestHip";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { readHumanOutlineSupport } from "../../test/skin-rig/readHumanOutlineSupport";
import { readHumanSkinFlat } from "../../test/skin-rig/readHumanSkinFlat";
import { readHumanTestHip } from "../../test/skin-rig/readHumanTestHip";
import { tellHumanTestHip } from "../../test/skin-rig/tellHumanTestHip";
import { sliceHumanSkin } from "./sliceHumanSkin";

const PEOPLE: readonly (readonly [string, IAutoMovieHumanParameters])[] = [
  ...(["averageWoman", "averageMan", "largeMan", "heavyMan", "child"] as const).map((name) => [name, HUMAN_TEST_PEOPLE[name].params] as const),
  // A slight and a heavy woman of one stature, an old man, and the young of 8 and 14 years.
  ...["hana", "imani", "oscar", "eli", "alex"].map((name) => [name, HUMAN_CAST[name]!.parameters] as const),
];

/** Length of the outline over which its slope is taken, in millimetres. */
const SPAN: number = 10;
/** Change of the slope over that length on a skin with a radius of 30 mm. A sharper turn shows as an edge. */
const EDGE: number = SPAN / 30;

/**
 * Turn at the seat of a smooth skin that takes half of the hip down to the thigh. The heavier a person
 * and the closer the fold lies under the seat, the sharper the stated girths themselves make it.
 */
function turnOf({ joints, body }: IHumanTestBody): number {
  const drop: number = body.hipBreadth / 2 * (1 - body.thighCircumference / (body.hipCircumference / 2 + body.buttockDepth));
  const share: number = SPAN / (body.buttockHeight - HUMAN_MEASURE_PLANES.thighCircumference({ joints }, body).point[1]);
  // It bends evenly to halfway and back again, and over the seat as much as under it.
  return 4 * drop * share * share / SPAN;
}

test.each(["averageWoman", "averageMan"] as const)("the thighs of %s are round inside and no flat faces", (name): void => {
  const { body, joints, sketches: { leg } }: IHumanTestBody = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params, undefined, "leg");
  const [, fold]: AutoMovieVector3Tuple = HUMAN_MEASURE_PLANES.thighCircumference({ joints }, body).point;
  for (const level of [fold, fold - 20, fold - 40, fold - 60]) {
    const points = sliceHumanSkin(level, [leg!.rows], []);
    const [across, along]: number[] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis]!)) - Math.min(...points.map((point) => point[axis]!)));
    // That of an ellipse of the same breadth and depth. Own: the adductors may fill the inner side by half as much again. A flat face has three times as much.
    const round: number = along! * Math.sqrt(4 / across!);
    assert.ok(readHumanSkinFlat(points) < 1.5 * round, `${readHumanSkinFlat(points).toFixed(1)} for ${round.toFixed(1)} at ${level.toFixed(0)}, ${across!.toFixed(1)} by ${along!.toFixed(1)}`);
  }
});

describe.each(PEOPLE)("the hip of %s", (_, params): void => {
  // All cases read the same drawing.
  let drawn: IHumanTestBody | undefined;
  let hip: IHumanTestHip | undefined;
  afterAll((): void => {
    drawn = hip = undefined;
  });
  const drawBody = (): IHumanTestBody => (drawn ??= drawHumanTestBody(params, undefined, "leg"));
  const drawOnce = (): readonly [IHumanTestBody, IHumanTestHip] => [drawBody(), hip ??= readHumanTestHip(drawBody())];

  test("stands out farthest behind at the height of the seat", (): void => {
    const [body, hip] = drawOnce();
    const { buttockHeight } = body.body;
    assert.ok(Math.abs(hip.seat - buttockHeight) <= Math.max(2, 0.005 * buttockHeight), tellHumanTestHip(body, hip));
  });

  test("runs from the waist into the thigh without an edge", (): void => {
    const [body, hip] = drawOnce();
    const seat: number = Math.max(EDGE, turnOf(body));
    const failed = hip.turns.filter(({ level, change }) => Math.abs(change) > (Math.abs(level - hip.seat) > SPAN ? EDGE : seat));
    const edges = failed.map(({ line, level, change }) => `${change.toFixed(3)} at ${level.toFixed(0)}, ${line} degrees`);
    const supports = failed.map(({ line, level }) => {
      const right: boolean = line > 90;
      const { trunk, leg, "leg.right": other } = body.sketches;
      return [line, ...[level - SPAN, level, level + SPAN].map((y) =>
        [y, readHumanOutlineSupport({ trunk: trunk!, leg: right ? other! : leg! }, y, right ? 180 - line : line, right)])];
    });
    assert.deepEqual(edges, [], edges.length ? `${edges.join(", ")}\nOutline ${JSON.stringify(supports)}\n${tellHumanTestHip(body, hip)}` : undefined);
  });

  test("ends inside both thighs and not as a blade in the gap between them", (): void => {
    const { sketches: { trunk, leg, "leg.right": right } } = drawBody();
    const leftDepth = AutoMovieGeometryLoftAssembly.prepareDistance(leg!);
    const rightDepth = right && right !== leg ? AutoMovieGeometryLoftAssembly.prepareDistance(right) : leftDepth;
    for (const side of [1, -1]) {
      const widest = trunk!.rows[0]!.reduce((best, point) => side * point[0] > side * best[0] ? point : best);
      const depth: number = (side === 1 ? leftDepth : rightDepth)([side * widest[0], widest[1], widest[2]]);
      const blend: number = 0.1836 * (side === 1 ? leg! : (right ?? leg)!).half!;
      assert.ok(depth < -0.8 * blend, `side ${side} depth ${depth} at ${widest} for a join of ${blend}`);
    }
  });

  test("has only the thighs for its skin beside the floor below the seat", (): void => {
    const { body: { buttockHeight }, sketches: { trunk, leg, "leg.right": right } } = drawBody();
    const shallow: string[] = [];
    const end: number = Math.min(...trunk!.rows.flat().map(([, y]) => y));
    let read: number = 0;
    for (const side of [1, -1]) {
      const own = side === 1 ? leg! : (right ?? leg)!;
      const depthOf = AutoMovieGeometryLoftAssembly.prepareDistance(own);
      const blend: number = 0.1836 * own.half!;
      // Nearer to the skin than the two are joined, the end of the trunk lifts the thigh in a step round the hip.
      // It leaves the seat evenly, so it has gone that deep a third of a thigh's radius lower. The thighs of a heavy person are wide and
      // the crotch is close under the seat, so there the last quarter of the way to it counts.
      const deep: number = Math.max(buttockHeight - own.half! / 3, end + (buttockHeight - end) / 4);
      for (const row of trunk!.rows) for (const [x, y, z] of row) {
        if (y > deep || side * x < 3 * blend) continue;
        ++read;
        const depth: number = -depthOf([side * x, y, z]);
        if (depth < blend) shallow.push(`${depth.toFixed(1)} for ${blend.toFixed(1)} at ${[x, y, z].map((one) => one.toFixed(0)).join(", ")}`);
      }
    }
    assert.ok(read > 0);
    assert.deepEqual(shallow, []);
  });

  test("has its girth, breadth and depth at the seat", (): void => {
    const [body, hip] = drawOnce();
    const { hipCircumference, hipBreadth, buttockDepth } = body.body;
    const wrong: string[] = [hipCircumference, hipBreadth, buttockDepth].flatMap((asked, i) =>
      (Math.abs(hip.sizes[i]! - asked) > Math.max(2, 0.005 * asked) ? [`${["girth", "breadth", "depth"][i]} ${(hip.sizes[i]! - asked).toFixed(1)}`] : []));
    assert.deepEqual(wrong, [], tellHumanTestHip(body, hip));
  });
});
