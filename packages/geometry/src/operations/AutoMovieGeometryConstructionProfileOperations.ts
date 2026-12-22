import { constructionProfileSurface as internalConstructionProfileSurface } from "../internal/construction-profile/constructionProfileSurface";
import { createConstructionProfile as internalCreateConstructionProfile } from "../internal/construction-profile/createConstructionProfile";
import { createConstructionProfileGrid as internalCreateConstructionProfileGrid } from "../internal/construction-profile/createConstructionProfileGrid";

/** Shared construction profile operations. */
export namespace AutoMovieGeometryConstructionProfileOperations {
  export const constructionProfileSurface = internalConstructionProfileSurface;
  export const createConstructionProfile = internalCreateConstructionProfile;
  export const createConstructionProfileGrid = internalCreateConstructionProfileGrid;
}
