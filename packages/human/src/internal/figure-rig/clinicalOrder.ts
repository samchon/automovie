import type {
  AutoMovieClinicalAxis,
  IAutoMovieJointAxes,
} from "@automovie/interface";

/** The clinical axes of a joint from the parent to the child. */
export function clinicalOrder(
  { rotationOrder, twistPlacement }: Pick<IAutoMovieJointAxes, "rotationOrder" | "twistPlacement">,
): readonly AutoMovieClinicalAxis[] {
  if (rotationOrder === "flexion-abduction-twist")
    return ["flexion", "abduction", "twist"];
  return twistPlacement === "distal"
    ? ["abduction", "flexion", "twist"]
    : ["twist", "abduction", "flexion"];
}
