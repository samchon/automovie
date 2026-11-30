import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
  IAutoMovieProficiency,
  IAutoMovieRandom,
} from "@automovie/interface";

import { HumanSkill } from "../../skill/internal/HumanSkill";
import { AutoMovieMotionHumanVariationDraw } from "./AutoMovieMotionHumanVariationDraw";

/*
 * The one reaction-time draw: a simple reaction's range read at a skill and
 * moved by a truncated standard normal, as a log-normal.
 *
 * A reaction time is positive and skewed toward long times (Luce 1986,
 * Response Times), so the time at a draw `z` of unit variance is
 * `m exp(s z - s^2 / 2)`, with `m` the range's mean at the skill and
 * `s = sqrt(ln(1 + c^2))` from its coefficient of variation `c`: the
 * log-normal of that mean and coefficient, as a duration's draw is
 * (`HumanSkill.jitter`). The draw is truncated at
 * `AutoMovieMotionHumanVariationDraw.TRUNCATE` spreads, so the time is bounded
 * and needs no floor. `AutoMovieMotionHumanVariation.reaction` reads it with
 * the performer's style and instance draws combined; a sync's latency outside
 * an action (`HumanResponse`) reads it from its own stream.
 */
export namespace motionHumanReaction {
  /*
   * The generic band of each sense, the same at every skill, since simple
   * reaction time does not differ with sport experience or skill level (Kida,
   * Oda and Matsumura 2005, Cogn Brain Res 22:257). The seen band is measured
   * whole; the heard and touch bands are the seen band times each sense's
   * within-subject ratio to sight, with the seen band's scatter and style, as
   * no trial-level dispersion of those senses was located. Each band's
   * truncated draw stays above 0.1 s. Each band keeps its own key, so a
   * performer's style is drawn for each sense on its own: no cited
   * within-subject correlation of simple reaction time across the senses was
   * located to tie them.
   */
  export const BANDS: Readonly<
    Required<IAutoMovieMotionHumanVariation.IReactions>
  > = {
    seen: {
      key: "variation.reaction.seen",
      novice: 0.213,
      elite: 0.213,
      unit: "s",
      source: {
        type: "cited",
        citation:
          "Woods et al. 2015, Front Hum Neurosci 9:131, Tables 1 and 2: simple visual reaction time 213 ms corrected for hardware delay, intersubject SD 26.8 ms and intraindividual CV 17.1 % of a 230.8 ms raw mean, so a scatter of sqrt(0.116^2 + 0.171^2) = 0.207 with a style share of 0.116^2 / 0.207^2 = 0.31",
      },
      axis: "reaction",
      scatter: [0.207, 0.207],
      style: 0.31,
    },
    heard: {
      key: "variation.reaction.heard",
      novice: 0.183,
      elite: 0.183,
      unit: "s",
      source: {
        type: "cited",
        citation:
          "the seen band times 284 / 331 = 0.858, the auditory to visual simple reaction time of the same 14 subjects (Shelton and Kumar 2010, Neurosci Med 1:30, section 4)",
      },
      axis: "reaction",
      scatter: [0.207, 0.207],
      style: 0.31,
    },
    touch: {
      key: "variation.reaction.touch",
      novice: 0.197,
      elite: 0.197,
      unit: "s",
      source: {
        type: "cited",
        citation:
          "the seen band times 271.3 / 292.8 = 0.927, the tactile to visual single-stimulus simple reaction time of the same 18 subjects (Forster et al. 2002, Exp Brain Res 143:480, Table 1)",
      },
      axis: "reaction",
      scatter: [0.207, 0.207],
      style: 0.31,
    },
  };

  /*
   * A reaction time at a combined draw.
   * Parameter skill: The skill the range is read at, on the range's axis.
   * Parameter range: The reaction's range, seconds.
   * Parameter z: The draw in spreads, of unit variance before truncation.
   * Returns: Seconds, positive.
   */
  export function seconds(
    skill: IAutoMovieMotionHumanSkill,
    range: IAutoMovieMotionHumanVariation.IRange,
    z: number,
  ): number {
    const axis: IAutoMovieProficiency.Axis = range.axis ?? "path";
    const mean: number = HumanSkill.quantity(
      skill,
      axis,
      range.novice,
      range.elite,
    );
    const cv: number =
      range.scatter === undefined
        ? 0
        : HumanSkill.quantity(skill, axis, range.scatter[0], range.scatter[1]);
    const spread: number = Math.sqrt(Math.log(1 + cv * cv));
    return mean * Math.exp(spread * z - (spread * spread) / 2);
  }

  /*
   * A reaction time drawn from one stream.
   * Parameter skill: The skill the range is read at.
   * Parameter range: The reaction's range, seconds.
   * Parameter random: The stream; reads its first uniform.
   * Returns: Seconds, positive.
   */
  export function draw(
    skill: IAutoMovieMotionHumanSkill,
    range: IAutoMovieMotionHumanVariation.IRange,
    random: IAutoMovieRandom,
  ): number {
    return seconds(
      skill,
      range,
      AutoMovieMotionHumanVariationDraw.normals({ random, index: 0 }, 1)[0]!,
    );
  }
}
