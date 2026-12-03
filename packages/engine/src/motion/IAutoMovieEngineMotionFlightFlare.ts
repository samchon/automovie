/** A descent flared onto the ground and the roll-out. */
export interface IAutoMovieEngineMotionFlightFlare {
  /** Selects a landing. */
  type: "flare";

  /** The runway's height, world metres. */
  ground: number;

  /** The height the flare begins above the runway, metres, positive. */
  height: number;

  /** The descent's angle below level before the flare, degrees, positive. */
  descent: number;

  /** The greatest sink at touchdown, metres per second, positive. */
  sink: number;

  /** The nose's angle above level at touchdown, degrees. */
  pitch: number;

  /** The speed at touchdown, metres per second, positive. */
  touchdown: number;

  /** The speed at the roll-out's end, metres per second, not negative. */
  speed: number;
}
