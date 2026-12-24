import type { IAutoMovieMotionInterval, IAutoMovieStagedCurve } from "@automovie/interface";

import type { IBaseUse } from "./IBaseUse";

/** One coordinate of a body, or the place or the attitude of its root, with all its bases. */
export interface IBaseTrack {
  /** Its name for a refusal. */
  readonly name: string;

  readonly kind: IAutoMovieStagedCurve["kind"];

  /** Seconds in which its body exists. */
  readonly life: IAutoMovieMotionInterval;

  /** Value that is stated at the begin, or `null`. */
  readonly value: readonly number[] | null;

  /** Rate that is stated at the begin, or `null`. */
  readonly rate: readonly number[] | null;

  /** Greatest acceleration that the rig states, or `null`. */
  readonly acceleration: number | null;

  /** Greatest difference of two values that are one. */
  readonly tolerance: number;

  /** What bases say about it, in order of their begin. */
  readonly uses: readonly IBaseUse[];
}
