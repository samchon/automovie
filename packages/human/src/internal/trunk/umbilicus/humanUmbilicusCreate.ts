import type {
  IAutoMovieHumanTrunkFeatureFrame,
  IAutoMovieHumanTrunkReliefNet,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanTrunkReliefNetFromFeature } from "../trunk-relief-net/humanTrunkReliefNetFromFeature";
import { HUMAN_UMBILICAL_PROFILE_RADIUS } from "../umbilical-profile/HUMAN_UMBILICAL_PROFILE_RADIUS";
import { humanUmbilicusFeature } from "./humanUmbilicusFeature";

/**
 * The window.
 *
 * @param frame The umbilical frame.
 * @param base The trunk's base surface.
 * @param halfPhase The phase half width that spans the pit's radius on the front, radians.
 * @returns The relief.
 */
export function humanUmbilicusCreate(
  frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
  base: IAutoMovieHumanTrunkReliefNet.IBase,
  halfPhase: number,
): IAutoMovieLoftRelief {
  return humanTrunkReliefNetFromFeature(
    "trunk.umbilicus",
    humanUmbilicusFeature(frame),
    {
      stations: {
        start: frame.origin[1] - HUMAN_UMBILICAL_PROFILE_RADIUS,
        end: frame.origin[1] + HUMAN_UMBILICAL_PROFILE_RADIUS,
      },
      phases: {
        start: 2 * Math.PI - halfPhase,
        end: 2 * Math.PI + halfPhase,
      },
      apex: { station: 0.5, phase: 0.5 },
    },
    base,
  );
}
