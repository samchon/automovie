import type { AutoMovieHumanoidRegion } from "../../../../skeleton/AutoMovieHumanoidRegion";
import type { IAutoMovieMotionHumanBindPartner } from "./IAutoMovieMotionHumanBindPartner";

/**
 * A binding to another of the partner's regions, such as the other wrist.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanBindPartnerRegion
  extends IAutoMovieMotionHumanBindPartner.ISlack {
  /** Discriminant of a binding to a second region. */
  type: "region";
  /**
   * The partner's other bound region, such as the other wrist; absent when
   * the restraint binds to a target.
   */
  region: AutoMovieHumanoidRegion;

  /** Never present: a region binding names no scene target. */
  target?: never;
}
