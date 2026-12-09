import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieQuaternion, IAutoMovieSkinRollHelper } from "@automovie/interface";

import { multiply } from "../rotation/quaternion/multiply";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { resolveSkinRollHelperRotation } from "./resolveSkinRollHelperRotation";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function axisAngle(ax: number, ay: number, az: number, deg: number): IAutoMovieQuaternion {
  const rad: number = (deg * Math.PI) / 180;
  const s: number = Math.sin(rad / 2);
  return { x: ax * s, y: ay * s, z: az * s, w: Math.cos(rad / 2) };
}

function closeQuat(actual: IAutoMovieQuaternion, expected: IAutoMovieQuaternion, tol: number = 1e-12): void {
  const dot: number =
    actual.x * expected.x +
    actual.y * expected.y +
    actual.z * expected.z +
    actual.w * expected.w;
  const sign: number = dot < 0 ? -1 : 1;
  assert.ok(Math.abs(actual.x * sign - expected.x) <= tol, `x: ${actual.x} vs ${expected.x}`);
  assert.ok(Math.abs(actual.y * sign - expected.y) <= tol, `y: ${actual.y} vs ${expected.y}`);
  assert.ok(Math.abs(actual.z * sign - expected.z) <= tol, `z: ${actual.z} vs ${expected.z}`);
  assert.ok(Math.abs(actual.w * sign - expected.w) <= tol, `w: ${actual.w} vs ${expected.w}`);
}

const CHILD_HELPER: IAutoMovieSkinRollHelper = {
  name: "leftUpperArmTwist",
  parent: "leftUpperArm",
  source: "leftUpperArm",
  rest: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
  rollAxis: "y",
  weight: -1,
};

describe("resolveSkinRollHelperRotation", (): void => {
  test("returns rest rotation when source is at rest", (): void => {
    const rest: IAutoMovieQuaternion = axisAngle(0, 0, 1, 35);
    closeQuat(resolveSkinRollHelperRotation(rest, rest, CHILD_HELPER), IDENTITY);
  });

  test("child counter-roll helper strips twist while keeping full swing", (): void => {
    const sourceRest: IAutoMovieQuaternion = axisAngle(1, 0, 0, 20);
    const swing: IAutoMovieQuaternion = axisAngle(0, 0, 1, 70);
    const twist: IAutoMovieQuaternion = axisAngle(0, 1, 0, 90);
    const sourcePosed: IAutoMovieQuaternion = multiply(sourceRest, multiply(swing, twist));

    const helperLocal: IAutoMovieQuaternion = resolveSkinRollHelperRotation(
      sourceRest,
      sourcePosed,
      CHILD_HELPER,
    );
    // World rotation relative to parent: sourceRest * swing * twist * helperLocal = sourceRest * swing.
    const composed: IAutoMovieQuaternion = multiply(sourcePosed, helperLocal);
    closeQuat(composed, multiply(sourceRest, swing));

    // Half counter-roll leaves exactly half the twist (45 deg) with full swing.
    const halfLocal: IAutoMovieQuaternion = resolveSkinRollHelperRotation(
      sourceRest,
      sourcePosed,
      { ...CHILD_HELPER, weight: -0.5 },
    );
    closeQuat(
      multiply(sourcePosed, halfLocal),
      multiply(sourceRest, multiply(swing, axisAngle(0, 1, 0, 45))),
    );
  });

  test("sibling roll helper transfers weighted roll into parent frame (VRM convention)", (): void => {
    const sourceRest: IAutoMovieQuaternion = axisAngle(0, 0, 1, 90);
    const twistLocal: IAutoMovieQuaternion = axisAngle(0, 1, 0, 80);
    const sourcePosed: IAutoMovieQuaternion = multiply(sourceRest, twistLocal);
    const sibling: IAutoMovieSkinRollHelper = {
      name: "leftLowerArmTwist",
      parent: "leftLowerArm",
      source: "leftHand",
      rest: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
      rollAxis: "y",
      weight: 0.5,
    };
    const helperLocal: IAutoMovieQuaternion = resolveSkinRollHelperRotation(
      sourceRest,
      sourcePosed,
      sibling,
    );
    // Local +Y rotated by sourceRest (+90 deg about Z) is -X in parent frame, so +40 deg roll about -X.
    const axisInParent = rotateVector(sourceRest, { x: 0, y: 1, z: 0 });
    const expected: IAutoMovieQuaternion = axisAngle(
      axisInParent.x,
      axisInParent.y,
      axisInParent.z,
      40,
    );
    closeQuat(helperLocal, expected);
  });
});
