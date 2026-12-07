import type {
  IAutoMovieHumanTrunkFeatureFrame,
  IAutoMovieHumanTrunkReliefNet,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanTrunkReliefNetFromFeature } from "../trunk-relief-net/humanTrunkReliefNetFromFeature";
import { humanSpinalGrooveFeature } from "./humanSpinalGrooveFeature";

/**
 * The window.
 *
 * @param frame The spinal frame.
 * @param half Half length of the furrow, mm.
 * @param base The trunk's base surface.
 * @param halfPhase The phase half width that spans the furrow's radius on the back, radians.
 * @returns The relief.
 */
export function humanSpinalGrooveCreate(
  frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
  half: number,
  base: IAutoMovieHumanTrunkReliefNet.IBase,
  halfPhase: number,
): IAutoMovieLoftRelief {
  return humanTrunkReliefNetFromFeature(
    "trunk.spinalGroove",
    humanSpinalGrooveFeature(frame, half),
    {
      stations: {
        start: frame.origin[1] - half,
        end: frame.origin[1] + half,
      },
      phases: { start: Math.PI - halfPhase, end: Math.PI + halfPhase },
      apex: { station: 0.5, phase: 0.5 },
    },
    base,
  );
}
