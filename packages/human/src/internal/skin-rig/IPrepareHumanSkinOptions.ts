/** Optional inputs when preparing a realistic Human skin for posing. */
export interface IPrepareHumanSkinOptions {
  /** Revision key identifying the shape input (default `"default"`). */
  revision?: string;

  /** Skeleton id published in `skeleton.id` (default `"human-realistic"`). */
  skeletonId?: string;

  /** Skinning blend method (`"dual-quaternion"` default, or `"linear"`). */
  method?: "linear" | "dual-quaternion";

  /** Include shape-scaled joint-driven corrective morph targets (default `true`). */
  correctives?: boolean;

  /** Optional separate eye globe pieces (metres) to attach to `leftEye`/`rightEye`. */
  eyePieces?: readonly {
    name: string;
    positions: readonly number[];
    indices: readonly number[];
  }[];
}
