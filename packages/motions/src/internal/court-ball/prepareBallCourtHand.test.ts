import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IBallCourtHandTarget } from "./IBallCourtHandTarget";
import { prepareBallCourtHand } from "./prepareBallCourtHand";

test("lowers a dribble palm with a fixed downward facing on either side", () => {
  const left = prepareBallCourtHand("dribbleRelease", "left", 0.18, 0.6, 0.12);
  const right = prepareBallCourtHand(
    "dribbleRelease",
    "right",
    0.18,
    0.6,
    0.12,
  );
  expectVector(left(0, 0).offset, { x: 0.234, y: -0.234, z: 0.162 });
  expectVector(right(1, 1).offset, { x: -0.234, y: -0.438, z: 0.162 });
  assert.deepEqual(left(1, 1).facing, { x: 0, y: -1, z: 0 });
  assert.deepEqual(right(1, 0), right(1, 1));
});

test("angles a bounce pass downward while keeping the chest pass level", () => {
  const chest = prepareBallCourtHand("chestPass", "left", 0.18, 0.6, 0.12);
  const bounce = prepareBallCourtHand("bouncePass", "right", 0.18, 0.6, 0.12);
  const push: IBallCourtHandTarget = chest(1, 1);
  const drop: IBallCourtHandTarget = bounce(1, 1);
  expectVector(chest(0, 0).offset, { x: 0.12, y: -0.12, z: 0.186 });
  expectVector(push.offset, { x: 0.156, y: -0.15, z: 0.504 });
  expectVector(drop.offset, { x: -0.156, y: -0.282, z: 0.504 });
  assert.deepEqual(push.facing, { x: -1, y: 0, z: 1 });
  assert.deepEqual(drop.facing, { x: 1, y: -0.4, z: 1 });
});

/** Compare measured offsets in metres at a tolerance below the authored precision. */
function expectVector(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-12, axis);
}
