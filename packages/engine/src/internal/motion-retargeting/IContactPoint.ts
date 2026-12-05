import type { IAutoMovieResolvedBone } from "@automovie/interface";

/**
 * Only the actual FK position is observed by contact classification/correction.
 */
export type IContactPoint = Pick<IAutoMovieResolvedBone, "worldPosition">;
