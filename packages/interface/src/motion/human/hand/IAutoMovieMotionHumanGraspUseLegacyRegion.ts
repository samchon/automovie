import type { AutoMovieHumanoidRegion } from "../../../skeleton/AutoMovieHumanoidRegion";

/**
 * An earlier untagged region place, read as `IRegion`.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanGraspUseLegacyRegion {
  /** Absent: the supplied `region` identifies the variant. */
  type?: never;

  /** The performer's own region the tool is used on, such as the jaw. */
  region: AutoMovieHumanoidRegion;
}
