import type { IAutoMovieTravelMotion } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { applyMatrix } from "./applyMatrix";
import { travelDelta } from "./travelDelta";

void test("slides a prismatic travel along its unit axis", (): void => {
  const motion = { kind: "prismatic", axis: { x: 0, y: 2, z: 0 }, min: 0, max: 5 } as IAutoMovieTravelMotion;
  assert.deepEqual(travelDelta(motion, 3), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 3, 0, 1]);
});

void test("turns a revolute travel about its pivot", (): void => {
  const motion = {
    kind: "revolute",
    axis: { x: 0, y: 3, z: 0 },
    pivot: { x: 1, y: 0, z: 0 },
    min: 0,
    max: Math.PI,
  } as IAutoMovieTravelMotion;
  const delta: number[] = travelDelta(motion, Math.PI / 2);
  assert.ok(vclose(applyMatrix(delta, { x: 1, y: 0, z: 0 }), { x: 1, y: 0, z: 0 }, 1e-12));
  assert.ok(vclose(applyMatrix(delta, { x: 2, y: 5, z: 0 }), { x: 1, y: 5, z: -1 }, 1e-12));
});
