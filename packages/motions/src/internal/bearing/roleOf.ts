import type {
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionSlot,
} from "@automovie/interface";

/**
 * The slot role a bearing part plays on a site.
 */
export function roleOf(
  effector: IAutoMovieMotionHumanEffector,
): IAutoMovieMotionSlot.Role {
  switch (effector.type) {
    case "hand":
      return "grip";
    case "foot":
      return "foot";
    case "pelvis":
      return "seat";
    case "back":
      return "back";
    case "knee":
      return "knee";
    case "shin":
    case "elbow":
    case "forearm":
    case "head":
    case "chest":
    case "implied":
    case "held":
    case "worn":
      // A prop's point pressed on the site leans on it, as a cane's tip or a
      // crutch's foot does on a step.
      return "lean";
  }
}
