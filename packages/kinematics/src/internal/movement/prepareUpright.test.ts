import { nclose } from "@automovie/config";
import type { IAutoMovieMotionSupportPlane, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareUpright } from "./prepareUpright";

const from: IAutoMovieRigidTransform = {
  position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const floor: IAutoMovieMotionSupportPlane = {
  point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 },
};
const velocity = { x: 3, y: 0, z: 4 };

test("a falling piece lands on its lowest point and friction dissipates its horizontal energy", () => {
  const g: number = 9.80665;
  const plan = prepareUpright(from, velocity, { ...floor, friction: 1 / g }, 2, 12, g / 2 - 1);
  assert.ok(plan);
  assert.deepEqual(plan.instants.map(({ label }) => label), ["landing", "rest"]);
  assert.ok(nclose(plan.instants[0]!.time, 3, 1e-12));
  assert.ok(nclose(plan.end, 8, 1e-12));
  // One second airborne, then 12.5 metres of sliding at -1 m/s².
  const stopped = plan.at(20).transform.position;
  assert.ok(nclose(stopped.x, 10.5, 1e-12) && nclose(stopped.z, 14, 1e-12));
  assert.ok(nclose(stopped.y, 1 - g / 2, 1e-12));
  assert.ok(nclose(plan.at(2.5).transform.position.y, 1 - g / 8, 1e-12));
  assert.equal(plan.at(-1).velocity.x, 0);
});

test("omitted landing friction arrests a body, explicit zero permits coasting", () => {
  const held = prepareUpright(from, velocity, floor, 0, 1, -1);
  const free = prepareUpright(from, velocity, { ...floor, friction: 0 }, 0, 1, -1);
  assert.ok(free && held);
  assert.equal(held.at(1).transform.position.x, 0);
  assert.ok(nclose(free.at(1).transform.position.x, 3, 1e-12));
  assert.equal(prepareUpright(from, velocity, floor, 0, 1, -2), null);
  assert.equal(prepareUpright(from, velocity, floor, 0, 1, NaN), null);
});
