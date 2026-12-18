import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

/** An arm over a helper's shoulders, its wrist on the far side of the neck. */
export function supportWalkDrape(
  side: AutoMovieHumanSide,
  helper: string,
): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side, surface: "wrist" },
    target: {
      type: "site",
      entity: helper,
      site: side === "left" ? "neckLeft" : "neckRight",
    },
  };
}
