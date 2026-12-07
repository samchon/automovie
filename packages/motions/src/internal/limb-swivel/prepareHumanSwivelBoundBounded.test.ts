import type {
  IAutoMovieMotionHumanSwivelBound,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanSwivelBoundBounded } from "./prepareHumanSwivelBoundBounded";

const ARM: IAutoMovieMotionHumanSwivelBound.IArm = {
  shoulder: { x: 0, y: 0, z: 0 },
  upper: 0.3,
  lower: 0.3,
};
const WRIST: IAutoMovieVector3 = { x: 0, y: 0, z: 0.36 };

describe("prepareHumanSwivelBoundBounded", () => {
  test("preserves hints that already satisfy all bounds or lie on degenerate reach lines", () => {
    // Require elbow y <= 0 (normal = -Y, margin = 0).
    const bound = prepareHumanSwivelBoundBounded(ARM, [
      { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: -1, z: 0 }, margin: 0 },
    ]);
    const validHint: IAutoMovieVector3 = { x: 0.24, y: -0.1, z: 0.18 };
    assert.equal(bound(WRIST, validHint), validHint);

    // Out of reach or collinear hint returns hint unchanged.
    const highHint: IAutoMovieVector3 = { x: 0.1, y: 0.2, z: 0.18 };
    assert.equal(bound({ x: 0, y: 0, z: 0.7 }, highHint), highHint);
    const collinear: IAutoMovieVector3 = { x: 0, y: 0, z: 0.2 };
    assert.equal(bound(WRIST, collinear), collinear);
  });

  test("projects a violating elbow hint onto the circle at the nearest admitted swivel inside resolution", () => {
    const bound = prepareHumanSwivelBoundBounded(ARM, [
      { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: -1, z: 0 }, margin: 0 },
    ]);
    // Hint in upper-right quadrant (x > 0, y > 0) violates y <= 0; nearest boundary is y = 0, x = +0.24, z = 0.18.
    const moved: IAutoMovieVector3 = bound(WRIST, { x: 0.2, y: 0.2, z: 0.18 });
    assert.ok(moved.y <= 0);
    assert.ok(moved.x > 0.23);
    assert.ok(nclose(moved.z, 0.18, 1e-12));
    assert.ok(nclose(Math.hypot(moved.x, moved.y), 0.24, 1e-12));
    assert.ok(vclose(moved, { x: 0.24, y: 0, z: 0.18 }, 0.005));
  });
});
