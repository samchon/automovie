import { readHumanFootSocketHeight } from "./readHumanFootSocketHeight";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("adds the socket's rotated height to the ankle's", () => {
  const point = { x: 0, y: -0.08, z: 0.1 };
  const level = { ankle: { x: 0, y: 0.1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  assert.ok(Math.abs(readHumanFootSocketHeight(level, point) - 0.02) < 1e-12);
  // A quarter turn about +X gives the socket y cos 90 - z sin 90 = -0.1.
  const half: number = Math.SQRT1_2;
  const pitched = { ankle: { x: 0, y: 0.1, z: 0 }, rotation: { x: half, y: 0, z: 0, w: half } };
  assert.ok(Math.abs(readHumanFootSocketHeight(pitched, point) - 0) < 1e-12);
});
