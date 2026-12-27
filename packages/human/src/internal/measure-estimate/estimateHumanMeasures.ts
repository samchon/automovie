import type { AutoMovieHumanSex } from "@automovie/interface";

import { HUMAN_BONE_MEASURES } from "./HUMAN_BONE_MEASURES";
import { HUMAN_MEASURE_ROWS } from "./HUMAN_MEASURE_ROWS";
import type { HumanMeasureName } from "./HumanMeasureName";
import type { IHumanMeasureEstimate } from "./IHumanMeasureEstimate";
import { holdHumanMeasure } from "./holdHumanMeasure";
import { prepareHumanMeasureSystem } from "./prepareHumanMeasureSystem";
import { shiftHumanMeasure } from "./shiftHumanMeasure";

/**
 * Every measure of a person, from those that are known.
 *
 * The measures of a sex are normal and vary together. The known ones give the hidden
 * traits of the person, and these give the rest: the conditional mean of the joint
 * distribution. Any set of known measures serves, also an empty one, which gives the
 * averages. A measure far from its mean is taken as it is, and the flesh that depends on it
 * is carried along the same straight lines. The bones learn of flesh only as far as the
 * survey reaches, and below its smallest people the mean of the face follows a survey of growth.
 * The tape over the kneecap lies 22 mm from that of the knee, and beyond the survey it gains as
 * much as the knee. On its own line it gained a quarter more and stood over a heavy knee as a step.
 *
 * The traits are one symmetric system of twelve equations, about 20,000 products in all
 * for one person. A person whose flesh lies beyond the survey has it solved for two right sides.
 *
 * @param given Known measures, mm, and the mass in kg.
 * @param ageYears Age of the person, whose means are those of growing people below eighteen.
 */
export function estimateHumanMeasures(
  given: Readonly<Partial<Record<HumanMeasureName, number>>>,
  sex: AutoMovieHumanSex,
  ageYears?: number,
  system: ReturnType<typeof prepareHumanMeasureSystem> = prepareHumanMeasureSystem(),
): Readonly<Record<HumanMeasureName, IHumanMeasureEstimate>> {
  const { rows: measures, byName } = HUMAN_MEASURE_ROWS[sex];
  const sites: HumanMeasureName[] = [];
  const size: number = measures[0]!.loadings.length;
  const right: number[] = new Array<number>(size).fill(0);
  const held: number[] = new Array<number>(size).fill(0);
  for (const { name, mean, spread, loadings, own } of measures) {
    const stated: number | undefined = given[name];
    if (stated === undefined) continue;
    sites.push(name);
    const value: number = stated -
      shiftHumanMeasure(name, sex, given.stature, ageYears);
    const hold: number = holdHumanMeasure(name, value, sex, given.stature);
    loadings.forEach((loading, i): void => {
      right[i]! += (loading * (value - mean)) / spread / own;
      held[i]! += (loading * (hold - mean)) / spread / own;
    });
  }
  const solve: (right: readonly number[]) => number[] = system(sex, sites);
  const flesh: readonly number[] = solve(right);
  // Within the survey nothing is held, and one solution serves both.
  const bones: readonly number[] = held.every((value, i) => value === right[i])
    ? flesh
    : solve(held);
  const { spread: run, loadings: links } = byName.kneeCircumference;
  const kneeBeyond: number = run * (dot(links, flesh) - dot(links, bones));
  return Object.fromEntries(
    measures.map((
      { name, mean, spread, loadings, own },
    ): [HumanMeasureName, IHumanMeasureEstimate] => {
      const value: number | undefined = given[name];
      const overKnee: boolean = name === "lowerThighCircumference";
      return [
        name,
        value === undefined
          ? {
              value: mean + shiftHumanMeasure(name, sex, given.stature, ageYears) + spread * dot(loadings, overKnee || HUMAN_BONE_MEASURES.has(name) ? bones : flesh)
                + (overKnee ? kneeBeyond : 0),
              // Few readers ask how far a person may lie from it, and each answer is a solution of its own.
              get deviation(): number {
                return spread * Math.sqrt(own + dot(loadings, solve(loadings)));
              },
            }
          : { value, deviation: 0 },
      ];
    }),
  ) as Record<HumanMeasureName, IHumanMeasureEstimate>;
}

function dot(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, value, i): number => sum + value * b[i]!, 0);
}
