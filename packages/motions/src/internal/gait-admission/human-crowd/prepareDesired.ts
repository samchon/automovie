import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanCrowd,
  IAutoMovieMotionHumanSkill,
  IAutoMovieRandom,
} from "@automovie/interface";

import { HUMAN_ATTRIBUTE_EFFECT_READERS } from "../../ensemble/HUMAN_ATTRIBUTE_EFFECT_READERS";
import { stream as humanAttributeStream } from "../../ensemble/human-attribute/stream";
import { latency as humanResponseLatency } from "../../seeded-variation/human-response/latency";
import { normal as humanSkillNormal } from "../../striking-timing/human-skill/normal";
import { resolve as humanSkillResolve } from "../../striking-timing/human-skill/resolve";
import { RUN_GAITS } from "../RUN_GAITS";
import { WALK_FROUDE } from "../WALK_FROUDE";
import type { DesiredRequest } from "./DesiredRequest";
import type { IDesiredEnsemble as IHumanCrowdDesiredEnsemble } from "./IDesiredEnsemble";
import type { IDesiredMember as IHumanCrowdDesiredMember } from "./IDesiredMember";
import { SLOWEST as HUMAN_CROWD_SLOWEST } from "./SLOWEST";
import { SPREAD as HUMAN_CROWD_SPREAD } from "./SPREAD";

/**
 * A member's desired speed and delay as the pass draws them: its gait's speed
 * at its leg length scaled by its keyed normal draw (floored at `SLOWEST`,
 * its spread widened in flight by low morale's fluctuation,
 * `HUMAN_ATTRIBUTE_EFFECTS.morale.fluctuation`), by fatigue and in flight by
 * morale, and its response latency when the request names one.
 * Parameter ensemble: The ensemble.
 * Parameter request: The request.
 * Returns: The reader of a member's desire, with the effects the request
 * reads prepared once.
 */
export function prepareDesired(
  ensemble: IHumanCrowdDesiredEnsemble,
  request: Pick<IAutoMovieMotionHumanCrowd.IRequest, DesiredRequest>,
): (m: IHumanCrowdDesiredMember) => IAutoMovieMotionHumanCrowd.IDesired {
  const froude: number =
    request.gait === "walk" ? WALK_FROUDE.normal : RUN_GAITS.run.froude;
  const { fluctuation, pace, speed: moraleSpeed } = HUMAN_ATTRIBUTE_EFFECT_READERS;
  return (m: IHumanCrowdDesiredMember): IAutoMovieMotionHumanCrowd.IDesired => {
    const skill: IAutoMovieMotionHumanSkill = humanSkillResolve(
      m.proficiency,
      ensemble.input.seed,
    );
    const random: IAutoMovieRandom = humanAttributeStream(
      ensemble.input.seed,
      ensemble.input.id,
      m.index,
      "crowd",
    );
    const speed: number =
      Math.sqrt(
        froude * AutoMovieEngineGravity.STANDARD * m.body.measure.hipHeight,
      ) *
      Math.max(
        HUMAN_CROWD_SLOWEST,
        1 +
          HUMAN_CROWD_SPREAD *
            (request.flight === true
              ? fluctuation(m.attributes.morale, 1)
              : 1) *
            humanSkillNormal(random, 0),
      ) *
      pace(m.attributes.fatigue, 0) *
      (request.flight === true ? moraleSpeed(m.attributes.morale, 1) : 1);
    const delay: number =
      request.latency === undefined
        ? 0
        : humanResponseLatency(
            skill,
            humanAttributeStream(
              ensemble.input.seed,
              ensemble.input.id,
              m.index,
              "crowd:latency",
            ),
            request.latency,
            false,
            m.attributes,
          );
    return { speed, delay };
  };
}
