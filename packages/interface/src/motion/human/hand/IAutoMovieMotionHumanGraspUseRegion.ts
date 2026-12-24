import type { AutoMovieHumanoidRegion } from "../../../skeleton/AutoMovieHumanoidRegion";

/**
 * The tool brought to a named region of the performer's own body.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanGraspUseRegion {
  /** Discriminant of a place at a body region. */
  type: "region";

  /** The performer's own region the tool is used on, such as the jaw. */
  region: AutoMovieHumanoidRegion;
}
