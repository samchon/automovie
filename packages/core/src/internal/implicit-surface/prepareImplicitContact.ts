import type { IAutoMovieResolvedBone } from "@automovie/interface";

import type { AutoMovieCoreImplicitSkinning } from "../../skinning/AutoMovieCoreImplicitSkinning";
import type { IImplicitProjector } from "./IImplicitProjector";
import { prepareImplicitRegions } from "./prepareImplicitRegions";

/** Resolve the crease on positions a caller has already skinned. */
export function prepareImplicitContact(
  input: AutoMovieCoreImplicitSkinning.IContactInput,
): AutoMovieCoreImplicitSkinning.IProjectContact {
  const projection: IImplicitProjector =
    prepareImplicitRegions(input).instantiate();
  return (
    posed: readonly IAutoMovieResolvedBone[],
    positions: ArrayLike<number>,
  ): AutoMovieCoreImplicitSkinning.IProjection => {
    projection.place(posed);
    return projection.project(positions);
  };
}
