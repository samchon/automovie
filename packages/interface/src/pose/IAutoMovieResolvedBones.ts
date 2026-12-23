import type { IAutoMovieResolvedBone } from "./IAutoMovieResolvedBone";

/**
 * The resolved bones of one pose at their canonical slots.
 *
 * Index by `AutoMovieGeometryBoneIndex[bone]`. The slot is independent of
 * traversal order or demand size. An undeclared or unreachable bone, or a
 * bone omitted from the producer's demand, reads as `undefined`. A demand
 * can compose ancestors for forward kinematics without returning their slots.
 *
 * An otherwise resolved bone can have a slot even if the pose has no explicit
 * articulation for it. Its world fields include the pose's root placement.
 */
export type IAutoMovieResolvedBones = readonly (
  | IAutoMovieResolvedBone
  | undefined
)[];
