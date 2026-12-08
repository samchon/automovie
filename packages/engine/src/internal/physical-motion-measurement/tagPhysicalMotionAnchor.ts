import type { IAutoMovieMeasurePhysicalMotionConstraint } from "@automovie/interface";

import type { ITaggedPhysicalMotionAnchor } from "./ITaggedPhysicalMotionAnchor";

/** Read a declared motion witness and resolve earlier untagged inputs by their mode member. */
export function tagPhysicalMotionAnchor(
  input: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor,
): ITaggedPhysicalMotionAnchor {
  if (
    input.type === "ray" ||
    (input.type === undefined && input.ray !== undefined)
  )
    return { type: "ray", bone: input.bone, ray: input.ray! };
  if (
    input.type === "blend" ||
    (input.type === undefined && input.blend !== undefined)
  )
    return { type: "blend", bone: input.bone, blend: input.blend! };
  return {
    type: "local",
    bone: input.bone,
    ...(input.localPoint === undefined
      ? {}
      : { localPoint: input.localPoint }),
  };
}
