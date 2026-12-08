import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { drawTruncatedNormalHumanVariationDisc } from "../../seeded-variation/drawTruncatedNormalHumanVariationDisc";
import { prepareScatter as humanSkillPrepareScatter } from "../../striking-timing/human-skill/prepareScatter";
import type { IHumanAidWalkStepsContext } from "./IHumanAidWalkStepsContext";

/**
 * Where a stepping foot lands: its authored mark moved by endpoint scatter,
 * `HumanSkill.scatter` of the step's distance over its swing (Schmidt et al.
 * 1979), drawn on a disc of `HUMAN_VARIATION_DRAW_TRUNCATE`
 * spreads on the floor.
 * The skill fixes the scatter's impulse; the step fixes the draw, the marks
 * and the duration.
 * Parameter context: The walk's skill and draw streams.
 * Returns: The reader of the mark the foot lands on, world metres, from the
 * station's place in the route, the stepping foot, where the foot stood and
 * the authored mark, world metres, and the step's duration; its swing is
 * two thirds of it.
 */
export function prepareHumanAidWalkStepsLand(
  context: IHumanAidWalkStepsContext,
): (
  index: number,
  side: AutoMovieHumanSide,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  duration: number,
) => IAutoMovieVector3 {
  const scatter: ReturnType<typeof humanSkillPrepareScatter> =
    humanSkillPrepareScatter(context.skill);
  return (
    index: number,
    side: AutoMovieHumanSide,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    duration: number,
  ): IAutoMovieVector3 => {
    const spread: number = scatter(
      Math.hypot(to.x - from.x, to.z - from.z),
      (2 * duration) / 3,
    );
    const [x, z]: [number, number] = drawTruncatedNormalHumanVariationDisc({
      random: context.random(`land${index}/${side}`),
      index: 0,
    });
    return AutoMovieEngineVector3.add(to, {
      x: spread * x,
      y: 0,
      z: spread * z,
    });
  };
}
