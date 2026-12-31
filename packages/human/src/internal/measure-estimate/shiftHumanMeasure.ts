import type { AutoMovieHumanSex } from "@automovie/interface";

import { HUMAN_FACE_GROWTH } from "./HUMAN_FACE_GROWTH";
import { HUMAN_MEASURE_EDGE } from "./HUMAN_MEASURE_EDGE";
import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";
import { HUMAN_STATURE_GROWTH } from "./HUMAN_STATURE_GROWTH";
import type { HumanMeasureName } from "./HumanMeasureName";
import { prepareHumanMeasureLinks } from "./prepareHumanMeasureLinks";

/**
 * How far the mean of a measure lies from the line of the adults for a person who still grows, or is shorter than any adult, in its unit.
 *
 * A small adult is hardly narrower than a tall one, but a child is. The head is nearly grown and takes its height from the trunk, so the
 * shoulders of a child lie lower than the line of the adults puts them, and every breadth and girth of the body is less.
 *
 * ESTIMATE: no survey took the side neck point of children. It lies under cervicale by the adults' share of the stature.
 *
 * The stature alone cannot tell a small woman from a girl. Who is stated to be younger than eighteen follows the lines of growth up to half way
 * between their greatest stature and the mean of the adults, and reaches the adults at that mean. ESTIMATE: so the shoulders of Snyder's youths of
 * 1425 to 1664 mm are missed by 9 at most.
 *
 * @param stature The person's stature in millimetres, where it is known.
 * @param ageYears The person's age. Without one the person is grown, unless shorter than any adult.
 */
export function shiftHumanMeasure(
  name: HumanMeasureName,
  sex: AutoMovieHumanSex,
  stature: number | undefined,
  ageYears: number = GROWN,
  survey?: ReturnType<typeof prepareHumanMeasureLinks>,
): number {
  const measured: HumanMeasureName = name === "sideNeckPointHeight"
    ? "cervicaleHeight"
    : name;
  const growth: ((stature: number, sex: AutoMovieHumanSex) => number) | undefined = HUMAN_STATURE_GROWTH[measured];
  if ((!growth && name !== "faceWidth") || stature === undefined) return 0;
  const table = survey?.table ?? HUMAN_MEASURE_TABLE[sex];
  const middle = table.stature[0]!;
  const run = table.stature[1]!;
  const lack: number = 1 - stature / middle;
  const way: number = Math.min(
    1,
    ageYears < GROWN
      ? 2 * (middle - stature) / (middle - LINES)
      : (lack - (HUMAN_MEASURE_EDGE[sex] * run) / middle) / PASSAGE,
  );
  if (way <= 0) return 0;
  const row = table[name];
  const mean = row[0]!;
  const spread = row[1]!;
  const shared = (survey ?? prepareHumanMeasureLinks(table)).correlation(name);
  const adult: number = mean + (shared * spread * (stature - middle)) / run;
  const under: number = (table[measured][0]! - mean) * stature / middle;
  const grown: number = growth
    ? growth(stature, sex) - under
    : mean * (1 - HUMAN_FACE_GROWTH[sex] * lack);
  return way * way * (3 - 2 * way) * (grown - adult);
}
/** Share of the adult stature over which the surveys of growth take over from that of the adults, so that they hold alone at eight years. ESTIMATE. */
const PASSAGE: number = 0.1;
/** Age in years at which a person is grown. ESTIMATE: girls are some two years earlier. */
const GROWN: number = 18;

/** Greatest stature of the means through which the lines of growth run, in millimetres. */
const LINES: number = 1400;
