import type { IAutoMovieMotionProfile } from "@automovie/interface";

/** One joint's profile and what its move publishes. */
export interface IProfileTravel {
  /** The moved link. */
  readonly link: string;

  /** How its value moves, in seconds after `offset`. */
  readonly profile: IAutoMovieMotionProfile;

  /** The film second of the profile's second zero; 0 when absent. */
  readonly offset?: number;

  /** The film second the drive lets go of a free joint; none when absent. */
  readonly release?: number;

  /** A value whose first passing is a cue; none when absent. */
  readonly passing?: {
    /** The value, in the joint's unit. */
    readonly value: number;

    /** The cue. */
    readonly cue: string;

    /** Whether a value that is never passed is refused. */
    readonly required: boolean;
  };

  /** The cue of its start; none when absent. */
  readonly begin?: string;

  /** The cue of its settling or release; none when absent. */
  readonly finish?: string;
}
