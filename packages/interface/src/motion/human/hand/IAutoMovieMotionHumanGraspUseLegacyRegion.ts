import type { AutoMovieHumanoidRegion } from "../../../skeleton/AutoMovieHumanoidRegion";

/** An earlier untagged region place, read as `IRegion`. */
export interface IAutoMovieMotionHumanGraspUseLegacyRegion {
  /** Absent: the supplied `region` identifies the variant. */
  type?: never;

  /** The performer's own region the tool is used on, such as the jaw. */
  region: AutoMovieHumanoidRegion;
}
