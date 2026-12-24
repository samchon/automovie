import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieHumanForceSite } from "../../contact/IAutoMovieHumanForceSite";

/**
 * An impulse delivered to a performer at a film instant, in world newton
 * seconds. Hit conversion and reaction laws exchange this record without
 * changing its force application site.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanImpulse {
  /** The discriminator. */
  kind: "impulse";

  /** The person it acts on. */
  subject: string;

  /** Where it acts. */
  at: IAutoMovieHumanForceSite;

  /** Film seconds. */
  time: number;

  /** World newton seconds, on the body. */
  impulse: IAutoMovieVector3;
}
