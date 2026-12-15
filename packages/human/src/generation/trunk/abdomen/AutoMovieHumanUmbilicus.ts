import type {
  IAutoMovieHumanTrunkFeature,
  IAutoMovieHumanTrunkFeatureFrame,
  IAutoMovieHumanTrunkReliefNet,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanUmbilicusCreate } from "../../../internal/trunk/umbilicus/humanUmbilicusCreate";
import { humanUmbilicusFeature } from "../../../internal/trunk/umbilicus/humanUmbilicusFeature";

/**
 * The umbilicus merged into the trunk: the pit as a relief window centred on
 * the front midline at omphalion, moving the skin back along the frame's axis.
 * Its own mirror: the window is symmetric about the midline, so the two sides
 * agree. The edge vanishes with slope and curvature (J7).
 */
export namespace AutoMovieHumanUmbilicus {
  /**
   * The pit as a feature.
   *
   * @param frame The umbilical frame.
   * @returns The pit as a height field.
   */
  export function feature(
    frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
  ): IAutoMovieHumanTrunkFeature {
    return humanUmbilicusFeature(frame);
  }

  /**
   * The window.
   *
   * @param frame The umbilical frame.
   * @param base The trunk's base surface.
   * @param halfPhase The phase half width that spans the pit's radius on the front, radians.
   * @returns The relief.
   */
  export function create(
    frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
    base: IAutoMovieHumanTrunkReliefNet.IBase,
    halfPhase: number,
  ): IAutoMovieLoftRelief {
    return humanUmbilicusCreate(frame, base, halfPhase);
  }
}
