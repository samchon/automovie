import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointAxes, IAutoMovieJointPose, IAutoMovieQuaternion } from "@automovie/interface";

import { distalTwistPrepareSolve } from "./distalTwistPrepareSolve";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const AXES: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
const HAND: IAutoMovieJointPose = { bone: "rightHand", flexion: 0, abduction: 0, twist: 0 };

/**
 * A wrist rotation of `degrees` about z composed with 0.277 rad about y. The
 * wrist's residual is least when the forearm takes the whole z share.
 */
function requested(degrees: number): IAutoMovieQuaternion {
  const z: number = (degrees * Math.PI) / 360;
  const y: number = 0.277 / 2;
  return {
    x: -Math.sin(z) * Math.sin(y),
    y: Math.cos(z) * Math.sin(y),
    z: Math.sin(z) * Math.cos(y),
    w: Math.cos(z) * Math.cos(y),
  };
}

describe("distalTwistPrepareSolve", () => {
  test("takes its own axial share from any starting twist and saturates at the range", () => {
    const fit = distalTwistPrepareSolve({
      lower: "rightLowerArm",
      effector: "rightHand",
      lowerBasis: { ...AXES, twistPlacement: "distal" },
      lowerFrame: undefined,
      effectorRest: IDENTITY,
      effectorBasis: AXES,
      effectorFrame: undefined,
      skeleton: { id: "fixed-wrist", bones: [] },
      clamps: {
        lower: (joint) => ({ ...joint, twist: Math.max(-90, Math.min(90, joint.twist ?? 0)) }),
        effector: () => HAND,
      },
      projectEffector: () => HAND,
    });
    const starts: number[] = [0, 45, -70];
    const roundoff: number = 64 * Number.EPSILON * (180 / Math.PI);
    const solve = (wanted: number, initial: number): number | null =>
      fit({
        joint: { bone: "rightLowerArm", flexion: 0, abduction: 0, twist: initial },
        effector: HAND,
        above: IDENTITY,
        rotation: requested(wanted),
      }).twist;

    const inside = starts.map((initial: number) => solve(30, initial));
    const beyond = starts.map((initial: number) => solve(120, initial));
    for (const value of inside) assert.ok(value !== null && nclose(value, 30, roundoff));
    assert.deepEqual(beyond, [90, 90, 90]);
    // Solving again in another order repeats each answer exactly.
    for (const i of [2, 1, 0]) {
      assert.equal(solve(120, starts[i]!), beyond[i]);
      assert.equal(solve(30, starts[i]!), inside[i]);
    }
  });
});
