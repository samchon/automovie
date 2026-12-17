import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { HUMAN_VARIATION_MECHANISMS } from "../../../seeded-variation/HUMAN_VARIATION_MECHANISMS";
import { readHumanVariationMechanisms } from "../../../seeded-variation/readHumanVariationMechanisms";
import { readHumanVariationRange } from "../../../seeded-variation/readHumanVariationRange";

/**
 * When each segment of a striking limb joins in, and how much of its way it goes.
 *
 * The segments start one after another from the trunk outwards (Putnam 1993,
 * "Sequential motions of body segments in striking and throwing skills"). A
 * novice holds the outer ones still for a share of their way (Vereijken et al.
 * 1992, "Free(z)ing degrees of freedom in skill acquisition"). Both the lag and
 * the held share are read at the performer's skill from the declared ranges,
 * whose sizes are provisional.
 *
 * @param segments How many segments the limb stages.
 * @param duration The seconds from the launch to the contact.
 */
export function coordinateStrike(
  context: IAutoMovieMotionHumanActionContext,
  segments: number,
  duration: number,
): Pick<IAutoMovieMotionHumanVariation.ICoordinated, "gains" | "delays" | "uses"> {
  const own: IAutoMovieMotionHumanVariation.IMechanisms | undefined =
    readHumanVariationMechanisms(context, undefined);
  const freezing: IAutoMovieMotionHumanVariation.IRange =
    own?.freezing ?? HUMAN_VARIATION_MECHANISMS.freezing;
  const lagging: IAutoMovieMotionHumanVariation.IRange =
    own?.lag ?? HUMAN_VARIATION_MECHANISMS.lag;
  const frozen: number = readHumanVariationRange(context.skill, freezing);
  const lag: number = readHumanVariationRange(context.skill, lagging);
  const last: number = Math.max(1, segments - 1);
  return {
    gains: Array.from(
      { length: segments },
      (_, i): number => 1 - (frozen * i) / last,
    ),
    delays: Array.from(
      { length: segments },
      (_, i): number => i * lag * duration,
    ),
    uses: [
      { key: freezing.key, value: frozen, source: freezing.source },
      { key: lagging.key, value: lag, source: lagging.source },
    ],
  };
}
