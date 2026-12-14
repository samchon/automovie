import type { IAutoMoviePhysicalPointBound } from "@automovie/interface";

import type { ITaggedPhysicalPointReference } from "./ITaggedPhysicalPointReference";

/** Bind a local or collider reference from the authored point-bound fields. */
export function tagPhysicalPointReference(
  input: IAutoMoviePhysicalPointBound.IReference,
): ITaggedPhysicalPointReference {
  return input.shape !== undefined
    ? {
        type: "shape",
        body: input.body,
        bone: input.bone,
        shape: input.shape,
      }
    : {
        type: "local",
        body: input.body,
        bone: input.bone,
        localPoint: input.localPoint,
      };
}
