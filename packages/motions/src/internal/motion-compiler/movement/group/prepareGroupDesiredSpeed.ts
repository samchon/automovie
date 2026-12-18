import { AutoMovieCoreGravity, AutoMovieCoreRandom } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionSpacingPace,
} from "@automovie/interface";

import { prepareEffect as humanAttributePrepareEffect } from "../../../ensemble/human-attribute/prepareEffect";
import { RUN_GAITS } from "../../../gait-admission/RUN_GAITS";
import { WALK_FROUDE } from "../../../gait-admission/WALK_FROUDE";
import { normal as humanSkillNormal } from "../../../striking-timing/human-skill/normal";

/**
 * Prepare how fast each member of a group wants to go, as the pace declares
 * it: the gait's speed at the member's own hip height by its Froude number,
 * times a normal draw keyed by the member's subject with the declared spread
 * as its coefficient of variation (floored at the declared least share), times
 * the declared fatigue effect on pace. The same law as `aae68a6b2c`
 * `human-crowd/prepareDesired` for a group that is not in flight.
 *
 * @param pace The declared pace.
 * @returns The reader of a member's desired speed, metres per second.
 */
export function prepareGroupDesiredSpeed(
  pace: IAutoMovieMotionSpacingPace,
): (performer: IAutoMovieMotionHumanPerformer) => number {
  const froude: number =
    pace.gait === "walk" ? WALK_FROUDE.normal : RUN_GAITS.run.froude;
  const fatigue: ((value: number | undefined, neutral: number) => number) | undefined =
    pace.effects === undefined
      ? undefined
      : humanAttributePrepareEffect(pace.effects.fatigue.pace);
  const spread: IAutoMovieMotionSpacingPace.ISpread | undefined = pace.spread;
  return (performer: IAutoMovieMotionHumanPerformer): number => {
    const share: number =
      spread === undefined
        ? 1
        : Math.max(
            spread.least,
            1 +
              (spread.deviation / spread.mean) *
                humanSkillNormal(
                  AutoMovieCoreRandom.createRandom(
                    AutoMovieCoreRandom.deriveSeed(
                      pace.seed,
                      "group",
                      performer.subject,
                      "pace",
                    ),
                  ),
                  0,
                ),
          );
    return (
      Math.sqrt(
        froude * AutoMovieCoreGravity.STANDARD * performer.body.measure.hipHeight,
      ) *
      share *
      (fatigue === undefined ? 1 : fatigue(performer.attributes?.fatigue, 0))
    );
  };
}
