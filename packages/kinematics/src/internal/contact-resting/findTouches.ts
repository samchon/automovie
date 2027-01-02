import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedMotion,
  IAutoMovieStagingReportRound,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { ITimed } from "../leg-solving/ITimed";
import type { IFoundTouch } from "./IFoundTouch";

/**
 * Automatic undeclared contact and impact detection is excluded from Kinematics.
 *
 * Returns no new touches and runs zero collision-response or strike-resolution work.
 */
export function findTouches(_timed: ITimed, _props: {
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[];
  readonly touches: readonly IFoundTouch[];
  readonly counts: ReadonlyMap<string, number>;
  readonly begin: number;
  readonly ends: () => Float64Array;
  readonly write: () => IAutoMovieStagedMotion | null;
  readonly impactLinks?: ReadonlyMap<Int32Array, readonly [number | null, number | null]>;
  readonly exhausted?: boolean;
}): IFound {
  return { next: null, open: [], fresh: [] };
}

/** What a check for undeclared touches found. */
interface IFound {
  /** What the next round is played with, or `null` when no touch asks for one. */
  readonly next: {
    /** Every touch, in order of time. */
    readonly touches: readonly IFoundTouch[];

    /** The rounds with those of the new touches. */
    readonly counts: ReadonlyMap<string, number>;
  } | null;

  /** Those that had their round and are not where it laid them. */
  readonly open: readonly IOpenTouch[];

  /** The new ones. They are open too when no further round is played. */
  readonly fresh: readonly IOpenTouch[];
}

/** A touch that differs from the movement, with what is left between both. */
interface IOpenTouch extends Pick<IAutoMovieStagingReportRound, "remains"> {
  readonly touch: IFoundTouch;
  /** The missed release, when it differs from the start of the contact. */
  readonly at?: number;
}
