import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLoftBodies } from "./IHumanLoftBodies";
import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import { prepareHumanBodyField } from "./prepareHumanBodyField";

const joints: IHumanLoftPreset["joints"] = { hips: [0, 900, 0] };
const parts: IHumanLoftPreset["parts"] = {
  trunk: {
    path: [{ joint: "hips" }], front: [0, 0, 1], detail: 5, symmetric: "around",
    profiles: [-200, 0, 200].map((level) => ({
      plane: { type: "placed", origin: [0, level, 0], side: [1, 0, 0], front: [0, 0, 1] },
      points: [[0, 100], [140, 0], [0, -100]],
    })),
  },
};
const marks: readonly IHumanLoftBodies.IMark[] = [0, 1, 2].flatMap((sketch) =>
  [0, 1, 2].map((point): IHumanLoftBodies.IMark => ["trunk", sketch, point]));
/** A body whose sides stand out and whose front comes ahead, both at the middle level alone. */
const stout = (by: number): readonly AutoMovieVector3Tuple[] =>
  marks.map(([, sketch, point]) => (sketch !== 1 ? [0, 0, 0] : point === 0 ? [0, 0, by] : point === 1 ? [by, 0, 0] : [0, 0, 0]));
const bodies: IHumanLoftBodies = {
  marks, list: [
    { sex: "male", bulk: 0.7, moves: stout(-8) },
    { sex: "female", bulk: 0.6, moves: stout(20) },
    { sex: "female", bulk: 0.5 },
  ],
};
const preset = {
  parts, joints, bodies,
  girths: [{ type: "tape", part: "trunk", sketch: 1, measure: "waistCircumference", girth: 760 }],
} as const;
const person = (bulk: number): IAutoMovieHumanBodyMeasures =>
  ({ stature: 1600, waistCircumference: 1600 * bulk }) as IAutoMovieHumanBodyMeasures;
const near = (actual: readonly number[], expected: readonly number[]): void =>
  actual.forEach((value, axis) => assert.ok(Math.abs(value - expected[axis]!) < 1e-6, `${actual} is not ${expected}`));

test("the build lies between the two bodies of the sex on either side of the bulk", (): void => {
  for (const [bulk, by] of [[0.3, 0], [0.5, 0], [0.55, 10], [0.6, 20], [0.9, 20]] as const) {
    const carry = prepareHumanBodyField(preset, person(bulk), "female");
    near(carry([140, 900, 0]), [140 + by, 900, 0]);
    near(carry([-140, 900, 0]), [-140 - by, 900, 0]);
    near(carry([0, 900, 100]), [0, 900, 100 + by]);
    near(carry([140, 1100, 0]), [140, 1100, 0]);
  }
  near(prepareHumanBodyField(preset, person(0.5), "male")([140, 900, 0]), [132, 900, 0]);
});

test("the build adds to where the bones have brought the skin", (): void => {
  const move = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [x, 1.1 * y, z + 6];
  near(prepareHumanBodyField(preset, person(0.6), "female", move)(move([140, 900, 0])), [160, 990, 6]);
});

test("a preset without other bodies keeps every point", (): void => {
  const point: AutoMovieVector3Tuple = [11, 700, -4];
  assert.deepEqual(prepareHumanBodyField({ parts, joints }, person(0.6), "female")(point), point);
  assert.deepEqual(
    prepareHumanBodyField({ ...preset, bodies: { marks, list: bodies.list.slice(1) } }, person(0.6), "male")(point), point);
});
