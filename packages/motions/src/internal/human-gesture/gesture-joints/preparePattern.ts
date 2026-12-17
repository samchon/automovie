import type { IAutoMovieMotionHumanGestureStroke } from "@automovie/interface";

import { prepareOscillation } from "../gesture-signal/prepareOscillation";
import { ANGLES as GESTURE_JOINTS_ANGLES } from "./ANGLES";
import type { GestureJointAngles } from "./GestureJointAngles";
import { write } from "./write";

/**
 * Evaluate a joint gesture at a share, writing its deltas into the record, or
 * adding them to it.
 */
export function preparePattern(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
  cycles: number,
  extent: number,
  additive: boolean,
): (
  joints: GestureJointAngles,
  u: number,
  envelope: number,
) => GestureJointAngles {
  const turn: number = 2 * Math.PI * cycles;
  const shake: ReturnType<typeof prepareOscillation> =
    prepareOscillation(cycles);
  switch (kind) {
    case "nod":
      return (
        joints: GestureJointAngles,
        u: number,
        envelope: number,
      ): GestureJointAngles => {
        const a: number = envelope * extent;
        write(
          joints,
          additive,
          "head",
          GESTURE_JOINTS_ANGLES.nod * a * (0.5 - 0.5 * Math.cos(turn * u)),
          0,
          0,
        );
        return joints;
      };
    case "shakeHead":
      return (
        joints: GestureJointAngles,
        u: number,
        envelope: number,
      ): GestureJointAngles => {
        const a: number = envelope * extent;
        write(
          joints,
          additive,
          "head",
          0,
          0,
          GESTURE_JOINTS_ANGLES.shake * a * shake(u),
        );
        return joints;
      };
    case "shrug":
      return (
        joints: GestureJointAngles,
        _u: number,
        envelope: number,
      ): GestureJointAngles => {
        const a: number = envelope * extent;
        write(
          joints,
          additive,
          "leftShoulder",
          0,
          GESTURE_JOINTS_ANGLES.shrug * a,
          0,
        );
        write(
          joints,
          additive,
          "rightShoulder",
          0,
          GESTURE_JOINTS_ANGLES.shrug * a,
          0,
        );
        write(
          joints,
          additive,
          "head",
          0,
          GESTURE_JOINTS_ANGLES.shrugHead * a,
          0,
        );
        return joints;
      };
    case "chinLift":
      return (
        joints: GestureJointAngles,
        _u: number,
        envelope: number,
      ): GestureJointAngles => {
        const a: number = envelope * extent;
        write(
          joints,
          additive,
          "head",
          GESTURE_JOINTS_ANGLES.chinLift * a,
          0,
          0,
        );
        return joints;
      };
    case "squareShoulders":
      return (
        joints: GestureJointAngles,
        _u: number,
        envelope: number,
      ): GestureJointAngles => {
        const a: number = envelope * extent;
        write(
          joints,
          additive,
          "leftShoulder",
          GESTURE_JOINTS_ANGLES.square * a,
          0,
          0,
        );
        write(
          joints,
          additive,
          "rightShoulder",
          GESTURE_JOINTS_ANGLES.square * a,
          0,
          0,
        );
        write(
          joints,
          additive,
          "chest",
          GESTURE_JOINTS_ANGLES.squareChest * a,
          0,
          0,
        );
        return joints;
      };
    case "slump":
      return (
        joints: GestureJointAngles,
        _u: number,
        envelope: number,
      ): GestureJointAngles => {
        const a: number = envelope * extent;
        write(
          joints,
          additive,
          "chest",
          GESTURE_JOINTS_ANGLES.slumpChest * a,
          0,
          0,
        );
        write(
          joints,
          additive,
          "spine",
          GESTURE_JOINTS_ANGLES.slumpSpine * a,
          0,
          0,
        );
        write(
          joints,
          additive,
          "head",
          GESTURE_JOINTS_ANGLES.slumpHead * a,
          0,
          0,
        );
        write(
          joints,
          additive,
          "leftShoulder",
          GESTURE_JOINTS_ANGLES.slumpGirdle * a,
          0,
          0,
        );
        write(
          joints,
          additive,
          "rightShoulder",
          GESTURE_JOINTS_ANGLES.slumpGirdle * a,
          0,
          0,
        );
        return joints;
      };
    case "wave":
    case "raiseHand":
    case "cheer":
    case "fistPump":
    case "stopPalm":
    case "point":
    case "palmsUp":
    case "beckon":
    case "clap":
    case "rubHands":
    case "palmsTogether":
    case "thumbsDown":
    case "touchFace":
    case "pushGlasses":
    case "scratchHead":
    case "bow":
      return (joints: GestureJointAngles): GestureJointAngles => joints;
  }
}
