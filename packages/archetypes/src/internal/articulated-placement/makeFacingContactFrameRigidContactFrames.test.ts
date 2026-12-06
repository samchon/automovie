import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { UP as Y } from "../world-axes/UP";
import { ZERO } from "../world-axes/ZERO";
import { makeFacingContactFrameRigidContactFrames } from "./makeFacingContactFrameRigidContactFrames";

const ORIGIN: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
const UNIT: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert(
    Math.hypot(
      actual.x - expected.x,
      actual.y - expected.y,
      actual.z - expected.z,
    ) <= 1e-12,
  );
}

describe("facing contact frame", (): void => {
  test("projects a diagonal hint and preserves the right-handed basis", (): void => {
    const frame = makeFacingContactFrameRigidContactFrames(
      UNIT,
      ORIGIN,
      { x: 0, y: 0, z: 2 },
      { x: 1, y: 1, z: 3 },
    );
    const rotate = (v: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, v);
    assert.deepEqual(frame.translation, ORIGIN);
    near(rotate(Y), Z);
    near(rotate(X), { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 });
    near(rotate(Z), { x: Math.SQRT1_2, y: -Math.SQRT1_2, z: 0 });
  });

  test("chooses a perpendicular default and admits a subnormal tangent", (): void => {
    for (const [normal, along] of [[X, Z], [Y, X]] satisfies [IAutoMovieVector3, IAutoMovieVector3][]) {
      const frame = makeFacingContactFrameRigidContactFrames(UNIT, ORIGIN, normal);
      near(AutoMovieEngineQuaternion.rotateVector(frame.rotation, X), along);
      near(AutoMovieEngineQuaternion.rotateVector(frame.rotation, Y), normal);
    }
    const frame = makeFacingContactFrameRigidContactFrames(UNIT, ORIGIN, Z, {
      x: 1e-320,
      y: 0,
      z: 1,
    });
    near(AutoMovieEngineQuaternion.rotateVector(frame.rotation, X), X);
  });

  test("refuses zero or collinear normal and tangent inputs", (): void => {
    for (const [normal, along] of [
      [ZERO, X],
      [Z, ZERO],
      [Z, Z],
      [Z, { x: 0, y: 0, z: -2 }],
    ] satisfies [IAutoMovieVector3, IAutoMovieVector3][])
      assert.throws(() => makeFacingContactFrameRigidContactFrames(UNIT, ORIGIN, normal, along));
  });
});
