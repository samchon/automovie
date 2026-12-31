import type { AutoMovieHumanSex } from "@automovie/interface";

import { HUMAN_BONE_MEASURES } from "./HUMAN_BONE_MEASURES";
import { HUMAN_MEASURE_EDGE } from "./HUMAN_MEASURE_EDGE";
import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "./HumanMeasureName";
import { prepareHumanMeasureLinks } from "./prepareHumanMeasureLinks";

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
export function holdHumanMeasure(
  name: HumanMeasureName,
  value: number,
  sex: AutoMovieHumanSex,
  stature?: number,
  survey?: ReturnType<typeof prepareHumanMeasureLinks>,
): number {
  if (HUMAN_BONE_MEASURES.has(name)) return value;
  const table = survey?.table ?? HUMAN_MEASURE_TABLE[sex];
  const row = table[name];
  const mean = row[0]!;
  const spread = row[1]!;
  const clamp = (expected: number, reach: number): number => Math.max(
    expected - reach,
    Math.min(expected + reach, value),
  );
  if (stature === undefined)
    return clamp(mean, HUMAN_MEASURE_EDGE[sex] * spread);
  // The two vary together by what they share of the traits.
  const middle = table.stature[0]!;
  const run = table.stature[1]!;
  const shared = (survey ?? prepareHumanMeasureLinks(table)).correlation(name);
  return clamp(
    mean + shared * spread * (stature - middle) / run,
    HUMAN_MEASURE_EDGE[sex] * spread * Math.sqrt(1 - shared * shared),
  );
}
