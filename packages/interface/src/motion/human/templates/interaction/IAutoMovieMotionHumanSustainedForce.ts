import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieHumanForceSite } from "../../contact/IAutoMovieHumanForceSite";
import type { IAutoMovieMotionHumanSustainedForceRead } from "./IAutoMovieMotionHumanSustainedForceRead";
import type { IAutoMovieMotionHumanSustainedForceValue } from "./IAutoMovieMotionHumanSustainedForceValue";

/**
 * A world force in newtons acting on a performer over a film-time interval in
 * seconds. The force may be constant or a deterministic callback of film time.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanSustainedForce {
  /** The discriminator. */
  kind: "sustained";

  /** The person it acts on. */
  subject: string;

  /** Where it acts. */
  at: IAutoMovieHumanForceSite;

  /** Film seconds, start. */
  start: number;

  /** Film seconds, end. */
  end: number;

  /** World newtons on the body, constant or a pure function of film seconds. */
  force: IAutoMovieMotionHumanSustainedForceValue;
}

/** The authored forms of a sustained force value. */
export namespace IAutoMovieMotionHumanSustainedForce {
  /**
   * A force value as authored: tagged, a bare vector read as `constant`, or a
   * bare function read as `rule`.
   */
  export type IValueInput =
    | IAutoMovieMotionHumanSustainedForceValue
    | IAutoMovieVector3
    | IAutoMovieMotionHumanSustainedForceRead;
}
