import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";

import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { humanHeadJointsOf } from "../../head/head-joints/humanHeadJointsOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanChinFloor } from "./IHumanChinFloor";
import { floorHumanChin } from "./floorHumanChin";

const EYE: AutoMovieVector3Tuple = [30, 1500, 80];
const { params } = HUMAN_TEST_PEOPLE.averageMan;
const measures: ReturnType<typeof humanBodyAnatomyResolve> = humanBodyAnatomyResolve(params);
const head: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(params, measures);

test("places the neck floor from both calibrated eye depths before fitting the trunk", () => {
  const unequal = {
    ...head, face: { ...head.face, eyeGlobe: { left: { axialLength: 22 }, right: { axialLength: 26 } } },
  };
  const skeleton = humanHeadJointsOf(measures, unequal);
  const shift = skeleton.eyes.right.centre[0] - skeleton.eyes.left.centre[0];
  assert.notEqual(shift, 0);
  const reference = floorHumanChin(EYE, measures, unequal, skeleton);
  for (const sign of [-1, 1]) {
    const left: AutoMovieVector3Tuple = [30, 1500 + sign, 80 - 2 * sign];
    const right: AutoMovieVector3Tuple = [-30, 1500 - sign, 80 + shift + 2 * sign];
    const floor = floorHumanChin(left, measures, unequal, skeleton, undefined, right);
    for (const name of ["menton", "end"] as const)
      assert.ok(floor[name].every((value, axis) => Math.abs(value - reference[name][axis]!) < 1e-9));
  }
});

test("runs the floor back and down from the menton at the stated inclination", (): void => {
  for (const submentalInclination of [5, 35]) {
    const { menton, shortest, end }: IHumanChinFloor = floorHumanChin(EYE, measures, { ...head, submentalInclination });
    const [down, back]: [number, number] = [menton[1] - end[1], menton[2] - end[2]];
    assert.ok(shortest > 0 && back > 0);
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(down, back) - shortest) < 1e-6);
    assert.ok(Math.abs(AutoMovieGeometryMath.atan2(down, back) * 180 / Math.PI - submentalInclination) < 1e-3);
  }
});

test("moves with the eye of the person", (): void => {
  const near: IHumanChinFloor = floorHumanChin(EYE, measures, head);
  const far: IHumanChinFloor = floorHumanChin([EYE[0], EYE[1] + 40, EYE[2] - 25], measures, head, humanHeadJointsOf(measures, head));
  assert.ok([[0, 40, -25], [0, 40, -25]].every((way, i) => way.every((off, axis) =>
    Math.abs([far.menton, far.end][i]![axis]! - [near.menton, near.end][i]![axis]! - off) < 1e-6)));
});
