import type { IAutoMovieMotionProfile } from "../../profile/IAutoMovieMotionProfile";

/** One joint's move on a profile. Moves of one link follow each other. */
export interface IAutoMovieMotionTravelTrack {
  /** The profiled move. */
  readonly type: "track";

  /** The revolute, continuous or prismatic link. */
  readonly link: string;

  /** How its value moves, in the joint's unit. */
  readonly profile: IAutoMovieMotionProfile;

  /**
   * Where the profile's second zero lies: an earlier cue, or a film second.
   * The film's own zero when absent.
   */
  readonly after?: string | number;

  /**
   * A value whose first passing publishes `launch:<link>`, where a carried
   * projectile leaves; none when absent or never passed.
   */
  readonly launch?: number;

  /**
   * The film second the drive lets go and the joint turns on at the rate it
   * had; driven to the end when absent.
   */
  readonly release?: number;

  /** Cue published as the move begins; none when absent. */
  readonly begin?: string;

  /** Cue published as the move settles or is let go; none when absent. */
  readonly finish?: string;
}
