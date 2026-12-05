import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDanceBeats,
} from "@automovie/interface";

import type { IDanceAsynchronyWarp } from "./IDanceAsynchronyWarp";
import { DANCE_ASYNCHRONY_MEAN } from "./DANCE_ASYNCHRONY_MEAN";
import { DANCE_ASYNCHRONY_SPREAD } from "./DANCE_ASYNCHRONY_SPREAD";
import { prepareHumanVariationDrawNormals } from "../seeded-variation/prepareHumanVariationDrawNormals";
import { quantity as humanSkillQuantity } from "../striking-timing/human-skill/quantity";

/**
 * When a dancer's movement meets each beat: the beat stays where the score
 * puts it, and the movement reaches it a little early, by a seeded asynchrony
 * drawn per beat.
 *
 * People who move to a beat anticipate it: the movement lands tens of
 * milliseconds before the beat (the negative mean asynchrony), and the
 * asynchrony varies from beat to beat; both shrink with musical training (Repp
 * 2005, Psychon Bull Rev 12:969; Repp and Su 2013, Psychon Bull Rev 20:403). The
 * mean runs from `MEAN`'s novice value to its elite one and the spread from
 * `SPREAD`'s on the `timing` axis; each beat's asynchrony is the mean plus the
 * spread times a standard normal truncated at
 * `HUMAN_VARIATION_DRAW_TRUNCATE` (that many spreads stay under
 * the mean at every skill, so every asynchrony is an anticipation), and no
 * larger than a quarter
 * of the time since the movement met the previous beat (the start, for the
 * first), so the movement keeps its order.
 *
 * The movement's time is the score's time warped piecewise linearly through
 * those meetings: the movement's start and end stay at the step's, and the
 * movement written for beat `k` is performed `asynchrony(k)` earlier. A dance
 * step's feet stand still and its hips turn at each beat, so the warp's corners
 * fall where the movement is at rest.
 * Parameter context: The dance's skill and draw streams.
 * Parameter beats: The step's beat clock.
 * Parameter duration: The step's seconds.
 * Returns: The warp between the score's time and the movement's.
 */
export function danceAsynchrony(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  beats: Pick<IAutoMovieMotionHumanDanceBeats, OfBeats>,
  duration: number,
): IDanceAsynchronyWarp {
  const mean: number = humanSkillQuantity(
    context.skill,
    "timing",
    DANCE_ASYNCHRONY_MEAN[0],
    DANCE_ASYNCHRONY_MEAN[1],
  );
  const spread: number = humanSkillQuantity(
    context.skill,
    "timing",
    DANCE_ASYNCHRONY_SPREAD[0],
    DANCE_ASYNCHRONY_SPREAD[1],
  );
  // The knots: score seconds and the movement's seconds, both increasing.
  const score: number[] = [0];
  const moved: number[] = [0];
  const normals: ReturnType<typeof prepareHumanVariationDrawNormals> =
    prepareHumanVariationDrawNormals(1);
  for (let k: number = 1; k <= beats.count; k++) {
    const beat: number = beats.at(k);
    const z: number = normals({
      random: context.random(`asynchrony${k}`),
      index: 0,
    })[0]!;
    const room: number = (beat - moved[moved.length - 1]!) / 4;
    score.push(beat);
    moved.push(beat - Math.min(room, mean + spread * z));
  }
  score.push(duration);
  moved.push(duration);
  // Piecewise linear through the knots, the first and last pieces carried on
  // outside them; a piece of no length (a first beat at the start) is a step.
  function prepareThrough(
    from: readonly number[],
    to: readonly number[],
  ): (t: number) => number {
    const spans: number[] = from
      .slice(1)
      .map((end: number, k: number): number => end - from[k]!);
    const rises: number[] = to
      .slice(1)
      .map((end: number, k: number): number => end - to[k]!);
    return (t: number): number => {
      let i: number = 1;
      while (i < from.length - 1 && t > from[i]!) ++i;
      const span: number = spans[i - 1]!;
      return span > 0
        ? to[i - 1]! + (rises[i - 1]! * (t - from[i - 1]!)) / span
        : to[i]!;
    };
  }
  return {
    score: prepareThrough(moved, score),
    performed: prepareThrough(score, moved),
  };
}

/**
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "skill" | "random";

/**
 * The alternatives of `OfBeats`'s site.
 */
type OfBeats = "at" | "count";
