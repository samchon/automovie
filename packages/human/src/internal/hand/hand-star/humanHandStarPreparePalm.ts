import { AutoMovieCoreMotionSampling } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandStarField,
} from "@automovie/interface";

import type { AutoMovieHumanHandStar } from "../../../generation/hand/palm/AutoMovieHumanHandStar";
import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import { humanMonotoneCubicPrepareInterpolate } from "../../loft-curves/monotone-cubic/humanMonotoneCubicPrepareInterpolate";
import { humanHandStarStarPoint } from "./humanHandStarStarPoint";

/** Prepare the palm's knuckle line and its web valleys. */
export function humanHandStarPreparePalm(
  field: IAutoMovieHumanHandStarField,
): IPalm {
  const prior: IAutoMovieHumanArmPrior.IHandPrior =
    HUMAN_ARM_PRIOR_PRIOR.hand;
  const knots: [number, number][] = [
    [prior.ends[0]![0]!, prior.ends[0]![1]!],
    [prior.ends[1]![0]!, prior.ends[1]![1]!],
    ...prior.webs.map(
      (w: IAutoMovieHumanArmPrior.IWeb): [number, number] => [w.b, w.a],
    ),
  ];
  const branch: number = prior.branch;
  const knuckle: (b: number) => number =
    humanMonotoneCubicPrepareInterpolate(knots);
  const span: number = knuckle(0) - branch;
  const smoother: (ratio: number) => number =
    AutoMovieCoreMotionSampling.prepareMinimumJerk().share;
  function skin(a: number, theta: number): AutoMovieVector3Tuple {
    let p: [number, number] = humanHandStarStarPoint(field, a, theta);
    for (const web of prior.webs) p = webbed(p, a, web, smoother);
    return [a, p[0], p[1]];
  }

  function point(u: number, theta: number): AutoMovieVector3Tuple {
    let a: number = branch + u * span;
    for (let i: number = 0; i < 3; i++)
      a =
        branch + u * (knuckle(humanHandStarStarPoint(field, a, theta)[0]) -
        branch);
    return skin(a, theta);
  }
  return { span, skin, point };
}

type IPalm = AutoMovieHumanHandStar.IPalm;

/**
 * Skin drawn in toward a web through the hand, in a valley that deepens up to it.
 */
function webbed(
  p: [number, number],
  a: number,
  web: IAutoMovieHumanArmPrior.IWeb,
  smoother: (ratio: number) => number,
): [number, number] {
  const g: number =
    web.depth *
    Math.exp(-0.5 * ((p[0] - web.b) / web.width) ** 2) *
    smoother((a - web.a + web.reach) / web.reach);
  return [p[0], web.c + (p[1] - web.c) * (1 - g)];
}
