import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { prepareHingedTwistStart } from "./prepareHingedTwistStart";

const multiply = AutoMovieGeometryQuaternion.multiply;
const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const ABOUT_X = prepareAxisAngle({ x: 1, y: 0, z: 0 });
const ABOUT_Y = prepareAxisAngle({ x: 0, y: 1, z: 0 });
const ABOUT_Z = prepareAxisAngle({ x: 0, y: 0, z: 1 });

const UPPER: IAutoMovieResolvedBone = {
  bone: "leftUpperArm",
  localRotation: IDENTITY,
  worldPosition: { x: 0, y: 0, z: 0 },
  worldRotation: IDENTITY,
};

describe("prepareHingedTwistStart", (): void => {
  test("finds the swivel minimizing wrist swing when elbow bends and forearm twists along effectorOffset", (): void => {
    // Forearm points along +Z; elbow bends 90° about +X while shoulder swivels about +Z.
    // At swivel = 60°, forearm axis points along ABOUT_Z(60) * ABOUT_X(90) * +Z.
    // Adding an arbitrary distal twist ABOUT_Z(40) after the elbow bend still requires ZERO wrist swing at swivel = 60°!
    const startOf = prepareHingedTwistStart({
      upper: UPPER,
      lowerRotation: IDENTITY,
      effectorOffset: { x: 0, y: 0, z: 0.25 },
      effectorBaseRotation: IDENTITY,
    });
    const elbow90 = ABOUT_X(90);
    const posed = (swivel: number) => ({ upper: ABOUT_Z(swivel), lower: elbow90 });

    const wanted = multiply(multiply(ABOUT_Z(60), elbow90), ABOUT_Z(40));
    const got = startOf(wanted)(posed)!;
    // Note: half-swivel principal axis can select 60° (where cos(swing/2)^2 = 1); verify wrist swing at `got` is zero!
    assert.ok(got !== null);
    const diff = (((got - 60 + 180) % 360) + 360) % 360 - 180;
    assert.ok(Math.abs(diff) <= 1e-9, `got ${got}`);
  });

  test("returns null for a zero-length forearm or an isotropic pure-twist swivel family", (): void => {
    const zeroLen = prepareHingedTwistStart({
      upper: UPPER,
      lowerRotation: IDENTITY,
      effectorOffset: { x: 0, y: 0, z: 0 },
      effectorBaseRotation: IDENTITY,
    });
    assert.equal(zeroLen(ABOUT_Y(30))(() => ({ upper: IDENTITY, lower: IDENTITY })), null);

    // Straight elbow (identity) with swivel about +Z (same axis as forearm distal twist) leaves wrist swing constant for all swivels!
    const straight = prepareHingedTwistStart({
      upper: UPPER,
      lowerRotation: IDENTITY,
      effectorOffset: { x: 0, y: 0, z: 0.25 },
      effectorBaseRotation: IDENTITY,
    });
    assert.equal(
      straight(ABOUT_Y(30))((swivel) => ({ upper: ABOUT_Z(swivel), lower: IDENTITY })),
      null,
    );
  });
});
