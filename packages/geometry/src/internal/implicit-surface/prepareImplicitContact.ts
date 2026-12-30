import type { IAutoMovieResolvedBone } from "@automovie/interface";

import type { AutoMovieGeometryImplicitSkinning } from "../../skinning/AutoMovieGeometryImplicitSkinning";
import type { IImplicitProjector } from "./IImplicitProjector";
import { prepareImplicitRegions } from "./prepareImplicitRegions";

/** Resolve the crease on positions a caller has already skinned. */
export function prepareImplicitContact(
  input: AutoMovieGeometryImplicitSkinning.IContactInput,
  index?: AutoMovieGeometryImplicitSkinning.IRegionIndex,
): AutoMovieGeometryImplicitSkinning.IProjectContact {
  const projection: IImplicitProjector =
    prepareImplicitRegions(input, index).instantiate();
  return (
    posed: readonly IAutoMovieResolvedBone[],
    positions: ArrayLike<number>,
  ): AutoMovieGeometryImplicitSkinning.IProjection => {
    projection.place(posed);
    return projection.project(positions);
  };
}
