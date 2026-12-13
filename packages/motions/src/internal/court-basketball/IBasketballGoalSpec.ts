import type { IAutoMovieQuaternion } from "@automovie/interface";

/** Shoulder-relative arm-length coordinates and root-frame palm orientation for one key. */
export interface IBasketballGoalSpec {
  /** Lateral arm-length share from shoulder midpoint (+X toward side's outer edge). */
  readonly x: number;

  /** Vertical arm-length share above shoulder midpoint. */
  readonly y: number;

  /** Forward arm-length share ahead of shoulder midpoint. */
  readonly z: number;

  /** Desired palm orientation in the performer's root axes. */
  readonly palm: IAutoMovieQuaternion;
}
