import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** Static inputs to the parent-first composition pass. */
export interface IPoseCompositionTables {
  /**
   * The count of rooted bones.
   */
  count: number;

  /**
   * Each bone's name, as its public record carries it.
   */
  names: readonly AutoMovieHumanoidBone[];

  /**
   * Each bone's parent row, -1 for a bone without one.
   */
  parents: Int32Array;

  /**
   * Each bone's rest rotation in its parent's frame, four numbers a bone (x,
   * y, z, w).
   */
  rests: Float64Array;

  /**
   * Each bone's rest offset in its parent's frame, metres, three numbers a
   * bone.
   */
  offsets: Float64Array;

  /**
   * Optional per-bone mask of offsets whose rotated components can overflow
   * binary64, precomputed once when building the tables (null when none).
   */
  far?: Uint8Array | null;
}
