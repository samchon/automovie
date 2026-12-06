import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { composeContactFramesRigidContactFrames } from "./composeContactFramesRigidContactFrames";
import { placeContactPointRigidContactFrames } from "./placeContactPointRigidContactFrames";

/** Compares vectors within ten binary64 ulps of unit-scale work. */
function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

/** A quarter turn about +Y: local +X to -Z, local +Z to +X. */
const QUARTER_Y: IAutoMovieTransform["rotation"] = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

test("places a child point in the parent as the two placements in turn", (): void => {
  const parent: IAutoMovieTransform = {
    translation: { x: 1, y: 2, z: 3 },
    rotation: QUARTER_Y,
    scale: { x: 1, y: 1, z: 1 },
  };
  const child: IAutoMovieTransform = {
    translation: { x: 0, y: 1, z: 2 },
    rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    scale: { x: 5, y: 5, z: 5 },
  };
  const composed: IAutoMovieTransform = composeContactFramesRigidContactFrames(parent, child);
  for (const local of [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 0.5, y: -2, z: 3 },
  ])
    near(
      placeContactPointRigidContactFrames(composed, local),
      placeContactPointRigidContactFrames(parent, placeContactPointRigidContactFrames(child, local)),
    );
  assert.deepEqual(composed.scale, child.scale);
});
