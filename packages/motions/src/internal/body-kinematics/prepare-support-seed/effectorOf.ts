import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import type { IEffector } from "./IEffector";
import type { ILimb } from "./ILimb";
import { LEFT_ARM } from "./LEFT_ARM";
import { LEFT_LEG } from "./LEFT_LEG";
import { RIGHT_ARM } from "./RIGHT_ARM";
import { RIGHT_LEG } from "./RIGHT_LEG";
import type { Target } from "./Target";

/**
 * A contact's effector; a target without axes constrains all world coordinates.
 */
export function effectorOf(
  part: IAutoMovieMotionHumanSupport.Part,
  target: Target,
): IEffector {
  const limb: ILimb | undefined =
    part === "leftHand"
      ? LEFT_ARM
      : part === "rightHand"
        ? RIGHT_ARM
        : part === "leftFoot"
          ? LEFT_LEG
          : part === "rightFoot"
            ? RIGHT_LEG
            : undefined;
  function holds(axis: "x" | "y" | "z"): boolean {
    return (
      target.axes === undefined ||
      target.axes.some((one: "x" | "y" | "z"): boolean => one === axis)
    );
  }
  const y: boolean = holds("y");
  return {
    limb,
    target,
    index: AutoMovieEngineBoneIndex[target.bone],
    x: holds("x"),
    y,
    z: holds("z"),
    floor:
      (limb === LEFT_LEG || limb === RIGHT_LEG) && target.goal.y === 0 && !y,
  };
}
