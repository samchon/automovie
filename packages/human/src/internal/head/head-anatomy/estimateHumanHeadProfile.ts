import type {
  IAutoMovieHumanError,
  IAutoMovieHumanHeadAnatomy,
} from "@automovie/interface";

import { humanParameterError } from "../../parameter-resolution/humanParameterError";
import { HUMAN_HEAD_ANATOMY_FACE } from "./HUMAN_HEAD_ANATOMY_FACE";

type Feature = "faceWidth" | "mandibularWidth" | "minimumFrontalWidth" | "faceHeight";
type Measure = "length" | "breadth" | Feature;
type Pair = readonly [women: number, men: number];

/**
 * Lewin and Hedegård (1970), doi:10.3109/00016357009028256, tables IV and V.
 * Means and standard deviations in mm, then the significant correlations
 * of the same employees aged 25 to 49. The numbers for head and face
 * breadth agree in table V and the parentheses on p. 940. The comparative
 * adjective there has the sexes reversed.
 */
const SAMPLE: Readonly<Record<Measure, readonly [mean: Pair, deviation: Pair]>> = {
  length: [
    [186.1, 195],
    [5.6, 6.2],
  ],
  breadth: [
    [145.8, 150],
    [4.8, 5.5],
  ],
  faceWidth: [
    [125.2, 133.4],
    [7.8, 6.4],
  ],
  mandibularWidth: [
    HUMAN_HEAD_ANATOMY_FACE.mandibularWidth.mean,
    [5.7, 6.2],
  ],
  minimumFrontalWidth: [
    [102.9, 106.8],
    [5.8, 5.3],
  ],
  faceHeight: [
    [112.3, 120.3],
    [8, 5.4],
  ],
};

/** A missing entry means no significant association for that sex.
 * The head's own length and breadth remain with the joint body estimate.
 * Their mutual correlations (.18 and .00) were not significant. */
const LINKS: readonly (readonly [target: Feature, source: Measure, women: number | null, men: number | null])[] = [
  ["faceWidth", "breadth", 0.77, 0.51],
  ["mandibularWidth", "faceWidth", 0.40, 0.37],
  ["mandibularWidth", "breadth", 0.33, null],
  ["mandibularWidth", "length", null, 0.33],
  ["minimumFrontalWidth", "breadth", 0.41, 0.24],
  ["minimumFrontalWidth", "length", 0.28, 0.24],
  ["minimumFrontalWidth", "faceWidth", 0.36, null],
  ["minimumFrontalWidth", "mandibularWidth", 0.33, 0.26],
  ["faceHeight", "faceWidth", 0.22, 0.22],
  ["faceHeight", "length", 0.28, 0.29],
  ["faceHeight", "minimumFrontalWidth", 0.32, 0.21],
  ["faceHeight", "mandibularWidth", 0.40, 0.31],
];

/**
 * Estimate absent dimensions from observations alone. Of several predictors
 * use the one with the smallest univariate residual variance, keeping the
 * first tie. This loses joint information but never adds correlated shifts
 * or feeds a prediction back as a measurement.
 *
 * ESTIMATE: the survey describes one workforce. Use it as a reference
 * only for a stated age in its range. Else keep the existing growth laws.
 * The warning follows the three-deviation convention of
 * `noteUnusualHumanMeasures`, applied to the residual of the fitted line.
 */
export function estimateHumanHeadProfile(
  given: IAutoMovieHumanHeadAnatomy.IInput, age: number | undefined, sex: 0 | 1, findings?: IAutoMovieHumanError[],
): Partial<Record<Feature, number>> {
  if (age === undefined || !(age >= 25 && age <= 49)) return {};
  if (!findings && given.faceWidth !== undefined && given.mandibularWidth !== undefined &&
      given.minimumFrontalWidth !== undefined && given.faceHeight !== undefined) return {};
  let breadth: number | undefined;
  if (
    given.length !== undefined &&
    given.length > 0 &&
    given.cephalicIndex !== undefined &&
    given.cephalicIndex > 0
  ) {
    const width = given.length * (given.cephalicIndex / 100);
    // Detect overflow of the product that converts the index to millimetres.
    if (width < Infinity) breadth = width;
  }
  const best: Partial<Record<Feature, number>> = {};
  const predicted: Partial<Record<Feature, number>> = {};
  for (const [target, source, women, men] of LINKS) {
    const r = sex === 0 ? women : men;
    if (r === null || r <= (best[target] ?? 0) || (!findings && given[target] !== undefined)) continue;
    const value = source === "breadth" ? breadth : given[source];
    if (value !== undefined && value > 0) {
      const [mean, spread] = SAMPLE[source];
      const [centre, deviation] = SAMPLE[target];
      const estimate = centre[sex] +
        r * deviation[sex] * ((value -
        mean[sex]) /
        spread[sex]);
      // The breadth coefficient can exceed one. Detect overflow of its prediction here.
      if (estimate === Infinity) continue;
      best[target] = r;
      predicted[target] = estimate;
    }
  }
  if (!findings) return predicted;
  for (const target of Object.keys(best) as Feature[]) {
    const value = given[target];
    if (value === undefined) continue;
    const expected = predicted[target]!;
    delete predicted[target];
    const r = best[target]!;
    const spread = SAMPLE[target][1][sex] * Math.sqrt(1 - r * r);
    if (value > 0 && Math.abs(value - expected) > 3 * spread)
      findings.push({
        ...humanParameterError("measurement", `$.head.${target}`, `within three residual standard deviations of ${expected} mm`,
          "The stated measure is unusual for the other observations in the Swedish adult sample. It is kept as given.", value),
        severity: "warning",
      });
  }
  return predicted;
}
