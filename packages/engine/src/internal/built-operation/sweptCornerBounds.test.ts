import type { IAutoMovieSubjectBox, IAutoMovieTravelMotion } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { sweptCornerBounds } from "./sweptCornerBounds";

const IDENTITY: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const SHIFT: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 2, 0, 0, 1];
const turn = (min: number, max: number): IAutoMovieTravelMotion =>
  ({ kind: "revolute", axis: { x: 0, y: 1, z: 0 }, pivot: { x: 0, y: 0, z: 0 }, min, max }) as IAutoMovieTravelMotion;
const near = (box: IAutoMovieSubjectBox, min: [number, number, number], max: [number, number, number]): boolean =>
  vclose(box.min, { x: min[0], y: min[1], z: min[2] }, 1e-12) && vclose(box.max, { x: max[0], y: max[1], z: max[2] }, 1e-12);

void test("bounds a prismatic corner by its two travel ends", (): void => {
  const motion = { kind: "prismatic", axis: { x: 0, y: 0, z: 2 }, min: -1, max: 2 } as IAutoMovieTravelMotion;
  assert.deepEqual(sweptCornerBounds(SHIFT, motion, { x: 1, y: 1, z: 1 }), { min: { x: 3, y: 1, z: 0 }, max: { x: 3, y: 1, z: 3 } });
});

void test("bounds a revolute corner by its ends and the arc's extremes between them", (): void => {
  assert.ok(near(sweptCornerBounds(IDENTITY, turn(0, Math.PI / 2), { x: 1, y: 0.5, z: 0 }), [0, 0.5, -1], [1, 0.5, 0]));
  assert.ok(near(sweptCornerBounds(IDENTITY, turn(-Math.PI, Math.PI), { x: 1, y: 0, z: 0 }), [-1, 0, -1], [1, 0, 1]));
  assert.ok(near(sweptCornerBounds(SHIFT, turn(0, Math.PI), { x: 0, y: 0, z: 1 }), [2, 0, -1], [3, 0, 1]));
});
