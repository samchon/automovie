import type { IAutoMovieResolvedBone } from "./IAutoMovieResolvedBone";

/**
 * The resolved bones of one pose, by each bone's fixed index
 * (`AutoMovieEngineBoneIndex`).
 *
 * A bone the producer did not resolve, undeclared, unreachable or not
 * requested, is undefined.
 */
export type IAutoMovieResolvedBones = readonly (
  | IAutoMovieResolvedBone
  | undefined
)[];
