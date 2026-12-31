import type { AutoMovieHumanSex } from "@automovie/interface";

import { HUMAN_BONE_MEASURES } from "./HUMAN_BONE_MEASURES";
import { HUMAN_MEASURE_ROWS } from "./HUMAN_MEASURE_ROWS";
import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "./HumanMeasureName";
import type { IHumanMeasureEstimate } from "./IHumanMeasureEstimate";
import { holdHumanMeasure } from "./holdHumanMeasure";
import { prepareHumanMeasureLinks } from "./prepareHumanMeasureLinks";
import { prepareHumanMeasureSystem } from "./prepareHumanMeasureSystem";
import { shiftHumanMeasure } from "./shiftHumanMeasure";

/**
 * The requested measures of a person, from all those that are known.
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
 * @param only Output names in the requested order. Omit for every survey row.
 * @param given Known measures, mm, and the mass in kg.
 * @param ageYears Age of the person, whose means are those of growing people below eighteen.
 * @param limited Receives the effective input to the skeletal estimate when growth and stature put a measure outside survey support.
 */
export function estimateHumanMeasures<Name extends HumanMeasureName = HumanMeasureName>(
  given: Readonly<Partial<Record<HumanMeasureName, number>>>,
  sex: AutoMovieHumanSex,
  ageYears?: number,
  system: ReturnType<typeof prepareHumanMeasureSystem> = prepareHumanMeasureSystem(),
  only?: readonly Name[],
  limited?: (name: HumanMeasureName, effective: number) => void,
): Readonly<Record<Name, IHumanMeasureEstimate>> {
  const { rows: measures, byName } = HUMAN_MEASURE_ROWS[sex];
  const wanted = only ? only.map((name) => byName[name]) : measures;
  let needFlesh = false;
  let needBones = false;
  for (const { name } of wanted) {
    if (given[name] !== undefined) continue;
    if (name === "lowerThighCircumference") {
      needFlesh = true;
      needBones = true;
    }
    else if (HUMAN_BONE_MEASURES.has(name)) needBones = true;
    else needFlesh = true;
    if (needBones && needFlesh) break;
  }
  if (!needBones && !needFlesh)
    return Object.fromEntries(wanted.map(({ name }) => [name, { value: given[name]!, deviation: 0 }])) as
      Record<Name, IHumanMeasureEstimate>;

  const links = given.stature === undefined ? undefined : prepareHumanMeasureLinks(HUMAN_MEASURE_TABLE[sex]);
  const sites: HumanMeasureName[] = [];
  const size = measures[0]!.loadings.length;
  const right = new Array<number>(size).fill(0);
  let held: number[] | undefined;
  for (const { name, mean, spread, loadings, own } of measures) {
    const stated = given[name];
    if (stated === undefined) continue;
    sites.push(name);
    const shift: number = shiftHumanMeasure(name, sex, given.stature, ageYears, links);
    const value: number = stated - shift;
    const hold = needBones ? holdHumanMeasure(name, value, sex, given.stature, links) : value;
    if (hold !== value) limited?.(name, hold + shift);
    // Until a measurement passes the survey edge both right sides coincide.
    if (needFlesh && hold !== value && !held) held = right.slice();
    for (let i = 0; i < size; ++i) {
      const loading = loadings[i]!;
      const add = (loading * ((needFlesh ? value : hold) - mean)) / spread / own;
      right[i]! += add;
      if (held) held[i]! += hold === value ? add : (loading * (hold - mean)) / spread / own;
    }
  }
  const solve = system(sex, sites);
  const first = solve(right);
  const bones = held && held.some((value, i) => value !== right[i]) ? solve(held) : first;
  const result = {} as Record<HumanMeasureName, IHumanMeasureEstimate>;
  for (const { name, mean, spread, loadings, own } of wanted) {
    const stated = given[name];
    if (stated !== undefined) {
      result[name] = { value: stated, deviation: 0 };
      continue;
    }
    const overKnee = name === "lowerThighCircumference";
    const traits = overKnee || HUMAN_BONE_MEASURES.has(name) ? bones : first;
    let kneeBeyond = 0;
    if (overKnee && first !== bones) {
      const knee = byName.kneeCircumference;
      kneeBeyond = knee.spread * (dot(knee.loadings, first) - dot(knee.loadings, bones));
    }
    result[name] = {
      value: mean + shiftHumanMeasure(name, sex, given.stature, ageYears, links) +
        spread * dot(loadings, traits) + kneeBeyond,
      get deviation(): number {
        return spread * Math.sqrt(own + dot(loadings, solve(loadings)));
      },
    };
  }
  return result;
}

function dot(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, value, i): number => sum + value * b[i]!, 0);
}
