import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCollapse,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { CollapseInstant } from "./CollapseInstant";
import { FOLD } from "./FOLD";

/**
 * An in-place collapse's fold: the entry, the knees' landing and the rest
 * over them, keyed on the floor with the pelvis over where it stood: the
 * keys to bind on the action clock.
 */
export function folded(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCollapse.IParams>,
): IAutoMovieMotionHumanPartPoseKeys<CollapseInstant>["props"] {
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  function key(
    at: "knees" | "hands" | "down",
  ): IAutoMovieMotionHumanPose.IKey<CollapseInstant> {
    const fold: { hip: number; knee: number; pitch: number } =
      FOLD[at === "down" ? "down" : "knees"];
    const legs: IAutoMovieMotionHumanJoints.Angles = {
      leftUpperLeg: [fold.hip, 5, 0],
      rightUpperLeg: [fold.hip, 5, 0],
      leftLowerLeg: [fold.knee, 0, 0],
      rightLowerLeg: [fold.knee, 0, 0],
    };
    return {
      time: at,
      posture: {
        ...entry,
        pitch: fold.pitch,
        roll: 0,
        joints: { ...entry.joints, ...legs },
        limbs: {},
      },
    };
  }
  return {
    keys: [
      { time: "sag", posture: { ...entry, limbs: {} } },
      // The knees land and stop before the trunk settles over them.
      key("knees"),
      key("hands"),
      key("down"),
    ],
    support: { type: "surface", under: entry.root },
    pivot: "hips",
  };
}
