import type { AutoMovieHumanSex } from "@automovie/interface";

import { HUMAN_BONE_MEASURES } from "./HUMAN_BONE_MEASURES";
import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "./HumanMeasureName";

/**
 * How many spreads from the mean the farthest of all surveyed people is expected: the normal
 * quantile of one in 2,208 women and one in 1,774 men.
 */
const EDGE: Readonly<Record<AutoMovieHumanSex, number>> = { female: 3.32, male: 3.26 };

/**
 * What a known measure tells about the bones of a person.
 *
 * The survey ties flesh and bone by a straight line over the people that it holds. Beyond
 * them flesh goes on growing and an adult's bones do not, so a measure of flesh tells the
 * bones no more than it does at the edge of the survey. The edge is that of people of the
 * same stature, since a small body has little flesh without being thin. A measure of bone
 * is taken as it is.
 *
 * @param stature The person's stature in millimetres, where it is known.
 */
export function holdHumanMeasure(name: HumanMeasureName, value: number, sex: AutoMovieHumanSex, stature?: number): number {
  if (HUMAN_BONE_MEASURES.has(name)) return value;
  const [mean, spread, ...ties] = HUMAN_MEASURE_TABLE[sex][name] as readonly [number, number, ...number[]];
  const [middle, run, ...links] = HUMAN_MEASURE_TABLE[sex].stature as readonly [number, number, ...number[]];
  const clamp = (expected: number, reach: number): number => Math.max(expected - reach, Math.min(expected + reach, value));
  if (stature === undefined) return clamp(mean, EDGE[sex] * spread);
  // The two vary together by what they share of the traits.
  const shared: number = ties.reduce((sum, tie, i) => sum + tie * links[i]!, 0);
  return clamp(mean + shared * spread * (stature - middle) / run, EDGE[sex] * spread * Math.sqrt(1 - shared * shared));
}
