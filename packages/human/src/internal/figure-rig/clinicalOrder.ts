import type { AutoMovieClinicalAxis } from "@automovie/interface";

import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";

/** The clinical axes of a joint from the parent to the child. */
export function clinicalOrder(
  { rotationOrder, twistPlacement }: Pick<IHumanJointAxes, "rotationOrder" | "twistPlacement">,
): readonly AutoMovieClinicalAxis[] {
  if (rotationOrder === "flexion-abduction-twist")
    return ["flexion", "abduction", "twist"];
  return twistPlacement === "distal"
    ? ["abduction", "flexion", "twist"]
    : ["twist", "abduction", "flexion"];
}
