import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanGraspUse,
} from "@automovie/interface";

/**
 * The region a grasp use presents its tool's working point to; none ahead of
 * the body. The place names are shorthands of their tagged forms, and an
 * untagged region predates the tag.
 */
export function graspUseRegion(
  input: IAutoMovieMotionHumanGraspUse.PlaceInput | undefined,
): AutoMovieHumanoidRegion | undefined {
  if (input === undefined || input === "ahead") return undefined;
  if (input === "mouth") return "mouth";
  switch (input.type) {
    case "ahead":
      return undefined;
    case "mouth":
      return "mouth";
    case "region":
    case undefined:
      return input.region;
  }
}
