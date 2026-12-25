import type { IAutoMovieLightDistribution } from "./IAutoMovieLightDistribution";
import type { IAutoMovieLightPicture } from "./IAutoMovieLightPicture";

/**
 * How the light of one place differs from direction to direction. Both parts
 * multiply the light's intensity, turn with its transform and hold in the haze
 * as on surfaces.
 */
export interface IAutoMovieLightPattern {
  /** A measured distribution. Absent, every direction gets the same. */
  distribution?: IAutoMovieLightDistribution;

  /** A picture that the light projects. Absent, it projects none. */
  picture?: IAutoMovieLightPicture;
}
