import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  IAutoMovieMotionHumanSeated,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareStandingLegs } from "../../../foot-support/prepareStandingLegs";
import type { prepareSeatedRoot } from "../../../seated-placement/prepareSeatedRoot";
import type { prepareRiseFeet } from "../prepareRiseFeet";

/**
 * What a rise plan reads its body from.
 */
export interface IScope {
  /**
   * The action's context.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRise.IParams>;

  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The seated heading, degrees.
   */
  yaw: number;

  /**
   * The entry's trunk pitch, degrees.
   */
  pitch0: number;

  /**
   * The relaxed upright joints.
   */
  relaxed: IAutoMovieMotionHumanPosture["joints"];

  /**
   * The legs' goals on a root over set feet (`stand.prepareLegs`).
   */
  legged: ReturnType<ReturnType<typeof prepareStandingLegs>>;

  /**
   * The legs while the feet are drawn back (`prepareRiseFeet`).
   */
  legsAt: ReturnType<typeof prepareRiseFeet>;

  /**
   * The seat's armrests the hands push on, if any.
   */
  rests: IAutoMovieMotionHumanSeated.ISeat["armrests"];

  /**
   * The seated root from a socket (`prepareSeatedRoot`).
   */
  entryRoot: ReturnType<typeof prepareSeatedRoot>;

  /**
   * The socket's edging forward on the seat, if it edges.
   */
  edged: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> | undefined;

  /**
   * The edging's seconds.
   */
  edging: number;

  /**
   * The socket where the rise begins.
   */
  begin: IAutoMovieVector3;

  /**
   * The socket where the rise stands.
   */
  goal: IAutoMovieVector3;

  /**
   * The drawn feet.
   */
  drawn: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /**
   * Each drawn foot's swing back, seconds; none for a foot left where it
   * was.
   */
  swings: Partial<Record<AutoMovieHumanSide, readonly [number, number]>>;

  /**
   * The seconds before the rise, edging and drawing the feet.
   */
  prepared: number;

  /**
   * The rise's seconds to seat-off.
   */
  away: number;

  /**
   * The rise's seconds.
   */
  rising: number;

  /**
   * The trunk's flexion seconds.
   */
  flex: number;

  /**
   * The trunk's pitch while it flexes.
   * Parameter t: Seconds of the rise.
   * Parameter peak: The peak flexion, degrees.
   * Returns: The pitch, degrees.
   */
  pitchAt: (t: number, peak: number) => number;

  /**
   * The peak trunk flexion, degrees.
   */
  peak: number;

  /**
   * The plan's seconds.
   */
  duration: number;

  /**
   * Seat-off, seconds.
   */
  seatOff: number;

  /**
   * The hands' release's seconds.
   */
  releasing: number;

  /**
   * When the hands are released, seconds.
   */
  released: number;

  /**
   * The share of the rise at which the socket stands (`rise.STOOD`).
   */
  STOOD: number;

  /**
   * The socket's rise's delay behind its forward travel (`rise.LAG`).
   */
  LAG: number;
}
