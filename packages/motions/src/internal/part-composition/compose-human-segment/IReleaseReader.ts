import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IRelease } from "./IRelease";

/**
 * How an overlay gives its channels back as it ends.
 */
export interface IReleaseReader {
  /** The carrier fade at a film second. */
  weight: (t: number, entering: number | undefined) => IRelease;

  /** The share an inherited channel starts at in a short overlay. */
  handoff: (t: number, release: number) => number;

  /** Whether the next overlay of its chain claims a bone. */
  retains: (bone: AutoMovieHumanoidBone) => boolean;
}
