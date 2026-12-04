import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { jumpPathUnwrap } from "./jumpPathUnwrap";
import { prepareJumpPath } from "./prepareJumpPath";
import { prepareJumpPathLerp } from "./prepareJumpPathLerp";

const rest: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

test("holds jump endpoints and follows minimum jerk between stops", () => {
  const start: IAutoMovieVector3 = { x: -2, y: 4, z: 8 };
  const end: IAutoMovieVector3 = { x: 2, y: 8, z: -8 };
  const at = prepareJumpPath(start, rest, end, rest, 2);

  assert.deepEqual(at(-1), start);
  assert.deepEqual(at(0), start);
  // One quarter of the clock is 53/512 of the minimum-jerk displacement.
  assert.deepEqual(at(0.5), { x: -1.5859375, y: 4.4140625, z: 6.34375 });
  assert.deepEqual(at(1), { x: 0, y: 6, z: 0 });
  assert.deepEqual(at(2), end);
  assert.deepEqual(at(5), end);
});

test("preserves the specified takeoff velocity and endpoint derivatives", () => {
  const velocity: IAutoMovieVector3 = { x: 2, y: 0, z: -4 };
  const at = prepareJumpPath(
    rest,
    velocity,
    { x: 4, y: 8, z: 12 },
    { x: 0, y: -2, z: 4 },
    2,
    { x: 4, y: 8, z: 0 },
  );

  // At the midpoint the endpoint slopes weigh ±5/16 s and the initial
  // acceleration weighs 1/16 s² on a two-second quintic.
  assert.deepEqual(at(1), { x: 2.875, y: 5.125, z: 3.5 });
  const step: number = 1e-6;
  const first: IAutoMovieVector3 = at(step);
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(first[axis] / step - velocity[axis]) < 1e-5);
});

test("interpolates the foot path and chooses the short turn across north", () => {
  const lerp = prepareJumpPathLerp({ x: -2, y: 4, z: 8 });
  assert.deepEqual(lerp({ x: 2, y: 8, z: -8 }, 0.25), {
    x: -1,
    y: 5,
    z: 4,
  });
  assert.equal(jumpPathUnwrap(-170, 170), 190);
  assert.equal(jumpPathUnwrap(170, -170), -190);
});
