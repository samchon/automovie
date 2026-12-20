import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { prepareHingedRotationStart } from "./prepareHingedRotationStart";

const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const ABOUT_Z = prepareAxisAngle({ x: 0, y: 0, z: 1 });
const UPPER: IAutoMovieResolvedBone = {
  bone: "leftUpperLeg",
  localRotation: IDENTITY,
  worldPosition: { x: 0, y: 0, z: 0 },
  worldRotation: IDENTITY,
};

describe("prepareHingedRotationStart", (): void => {
  const startOf = prepareHingedRotationStart({
    upper: UPPER,
    lowerRotation: IDENTITY,
    effectorBaseRotation: IDENTITY,
  });

  test("recovers the exact swivel angle in [0, 360) where the end joint needs zero articulation", (): void => {
    const posed = (swivel: number) => ({ upper: ABOUT_Z(swivel), lower: IDENTITY });

    for (const targetSwivel of [0, 42, 135, 295]) {
      const got = startOf(ABOUT_Z(targetSwivel))(posed)!;
      const diff = (((got - targetSwivel + 180) % 360) + 360) % 360 - 180;
      assert.ok(Math.abs(diff) <= 1e-10, `expected ${targetSwivel}, got ${got}`);
    }
  });

  test("returns null when scalar parts vanish at both 0° and 180° swivels", (): void => {
    // Desired rotation is 180° about +X while swivel turns purely about +Z -> local scalar part is 0 for all swivels!
    const flipX = prepareAxisAngle({ x: 1, y: 0, z: 0 })(180);
    const posed = (swivel: number) => ({ upper: ABOUT_Z(swivel), lower: IDENTITY });
    assert.equal(startOf(flipX)(posed), null);
  });
});
