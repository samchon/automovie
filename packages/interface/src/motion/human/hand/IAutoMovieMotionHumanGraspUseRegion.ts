import type { AutoMovieHumanoidRegion } from "../../../skeleton/AutoMovieHumanoidRegion";

/** The tool brought to a named region of the performer's own body. */
export interface IAutoMovieMotionHumanGraspUseRegion {
  /** Discriminant of a place at a body region. */
  type: "region";

  /** The performer's own region the tool is used on, such as the jaw. */
  region: AutoMovieHumanoidRegion;
}
