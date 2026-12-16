import type { IAutoMovieTransform } from "@automovie/interface";

/** Bone and helper hierarchy fields used before applying motion. */
export interface IGltfJointSource {
  /** Source parent or null for the skeleton root. */
  readonly parent: string | null;
  /** Authored joint frame relative to its parent. */
  readonly rest: IAutoMovieTransform;
  /** Whether a palette entry needs a separate scale channel. */
  readonly stretch?: boolean;
}
