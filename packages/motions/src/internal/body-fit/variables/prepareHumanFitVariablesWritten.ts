import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ZERO_TUPLE } from "../../reference-frames/ZERO_TUPLE";
import type { ITurned } from "./prepare-human-fit-variables-written/ITurned";

/**
 * The posture the variables write over another.
 * Parameter variables: The variables.
 * Parameter posture: The posture written over.
 * Returns: The reader of the posture with the values written, by its joint
 * angles alone, from the values.
 */
export function prepareHumanFitVariablesWritten(
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
  posture: IAutoMovieMotionHumanPosture,
): (x: Float64Array) => IAutoMovieMotionHumanPosture {
  let placeX: number = -1;
  let placeY: number = -1;
  let placeZ: number = -1;
  let yawIndex: number = -1;
  let pitchIndex: number = -1;
  let rollIndex: number = -1;
  const turned: ITurned[] = [];
  const turnedAt: (ITurned | undefined)[] = [];
  for (let i: number = 0; i < variables.length; ++i) {
    const v: IAutoMovieMotionHumanJacobian.IVariable = variables[i]!;
    if (v.kind === "place") {
      if (v.axis === "x") placeX = i;
      else if (v.axis === "y") placeY = i;
      else placeZ = i;
    } else if (v.kind === "heading") {
      if (v.axis === "yaw") yawIndex = i;
      else if (v.axis === "pitch") pitchIndex = i;
      else rollIndex = i;
    } else {
      const boneIndex: number = AutoMovieEngineBoneIndex[v.bone];
      const joint: ITurned | undefined = turnedAt[boneIndex];
      if (joint === undefined) {
        const made: ITurned = {
          bone: v.bone,
          was: posture.joints[v.bone] ?? ZERO_TUPLE,
          axes: [{ axis: v.axis, i }],
        };
        turned.push(made);
        turnedAt[boneIndex] = made;
      } else joint.axes.push({ axis: v.axis, i });
    }
  }
  const turnedCount: number = turned.length;
  const turnedBones: AutoMovieHumanoidBone[] = new Array<AutoMovieHumanoidBone>(
    turnedCount,
  );
  const turnedBase0: Float64Array = new Float64Array(turnedCount);
  const turnedBase1: Float64Array = new Float64Array(turnedCount);
  const turnedBase2: Float64Array = new Float64Array(turnedCount);
  const turnedIdx0: Int32Array = new Int32Array(turnedCount).fill(-1);
  const turnedIdx1: Int32Array = new Int32Array(turnedCount).fill(-1);
  const turnedIdx2: Int32Array = new Int32Array(turnedCount).fill(-1);
  for (let k: number = 0; k < turnedCount; ++k) {
    const entry: ITurned = turned[k]!;
    turnedBones[k] = entry.bone;
    turnedBase0[k] = entry.was[0];
    turnedBase1[k] = entry.was[1];
    turnedBase2[k] = entry.was[2];
    for (let a: number = 0; a < entry.axes.length; ++a) {
      const axis: ITurned["axes"][number] = entry.axes[a]!;
      if (axis.axis === 0) turnedIdx0[k] = axis.i;
      else if (axis.axis === 1) turnedIdx1[k] = axis.i;
      else turnedIdx2[k] = axis.i;
    }
  }
  const baseRoot: IAutoMovieVector3 = posture.root;
  const baseRootX: number = baseRoot.x;
  const baseRootY: number = baseRoot.y;
  const baseRootZ: number = baseRoot.z;
  const baseYaw: number = posture.yaw;
  const basePitch: number = posture.pitch;
  const baseRoll: number = posture.roll;
  const baseJoints: IAutoMovieMotionHumanPosture["joints"] = posture.joints;
  return (x: Float64Array): IAutoMovieMotionHumanPosture => {
    const root: IAutoMovieVector3 = {
      x: placeX >= 0 ? x[placeX]! : baseRootX,
      y: placeY >= 0 ? x[placeY]! : baseRootY,
      z: placeZ >= 0 ? x[placeZ]! : baseRootZ,
    };
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...baseJoints };
    for (let k: number = 0; k < turnedCount; ++k) {
      const i0: number = turnedIdx0[k]!;
      const i1: number = turnedIdx1[k]!;
      const i2: number = turnedIdx2[k]!;
      joints[turnedBones[k]!] = [
        i0 >= 0 ? x[i0]! : turnedBase0[k]!,
        i1 >= 0 ? x[i1]! : turnedBase1[k]!,
        i2 >= 0 ? x[i2]! : turnedBase2[k]!,
      ];
    }
    return {
      ...posture,
      root,
      yaw: yawIndex >= 0 ? x[yawIndex]! : baseYaw,
      pitch: pitchIndex >= 0 ? x[pitchIndex]! : basePitch,
      roll: rollIndex >= 0 ? x[rollIndex]! : baseRoll,
      joints,
      limbs: {},
    };
  };
}
