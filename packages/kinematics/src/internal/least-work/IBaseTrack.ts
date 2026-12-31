import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IBaseLimits } from "./IBaseLimits";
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

  /** Rate at the begin, or `null` for none. */
  readonly rate: readonly number[] | null;

  /** Whether nobody stated that rate, so that a base which begins there begins with its own. */
  readonly open: boolean;

  /** What the rig allows. */
  readonly limits: IBaseLimits;

  /** Greatest difference of two values that are one. */
  readonly tolerance: number;

  /** Greatest difference of two seconds that are one. */
  readonly time: number;

  /** Seconds at which every fit reads its law on both sides. Absent, only its bends are knots. */
  readonly instants?: readonly number[];

  /** What bases say about it, in order of their begin. */
  readonly uses: readonly IBaseUse[];
}
