import type { AutoMovieHumanSex } from "@automovie/interface";

import { HUMAN_FACE_GROWTH } from "./HUMAN_FACE_GROWTH";
import { HUMAN_MEASURE_EDGE } from "./HUMAN_MEASURE_EDGE";
import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";
import { HUMAN_STATURE_GROWTH } from "./HUMAN_STATURE_GROWTH";
import type { HumanMeasureName } from "./HumanMeasureName";

/** Share of the adult stature over which the surveys of growth take over from that of the adults, so that they hold alone at eight years. ESTIMATE. */
const PASSAGE: number = 0.1;

/**
 * How far the mean of a measure lies from the line of the adults for a person shorter than any of them, in its unit.
 *
 * A small adult is hardly narrower than a tall one, but a child is. The head is nearly grown and takes its height from the trunk, so the
 * shoulders of a child lie lower than the line of the adults puts them, and every breadth and girth of the body is less.
 *
 * ESTIMATE: no survey took the side neck point of children. It lies under cervicale by the adults' share of the stature.
 *
 * @param stature The person's stature in millimetres, where it is known.
 */
export function shiftHumanMeasure(name: HumanMeasureName, sex: AutoMovieHumanSex, stature: number | undefined): number {
  const measured: HumanMeasureName = name === "sideNeckPointHeight" ? "cervicaleHeight" : name;
  const growth: ((stature: number, sex: AutoMovieHumanSex) => number) | undefined = HUMAN_STATURE_GROWTH[measured];
  if ((!growth && name !== "faceWidth") || stature === undefined) return 0;
  const [middle, run, ...links]: readonly number[] = HUMAN_MEASURE_TABLE[sex].stature;
  const [mean, spread, ...ties]: readonly number[] = HUMAN_MEASURE_TABLE[sex][name];
  const lack: number = 1 - stature / middle!;
  const way: number = Math.min(1, (lack - (HUMAN_MEASURE_EDGE[sex] * run!) / middle!) / PASSAGE);
  if (way <= 0) return 0;
  const shared: number = ties.reduce((sum, tie, i) => sum + tie * links[i]!, 0);
  const adult: number = mean! + (shared * spread! * (stature - middle!)) / run!;
  const under: number = (HUMAN_MEASURE_TABLE[sex][measured][0]! - mean!) * stature / middle!;
  const grown: number = growth ? growth(stature, sex) - under : mean! * (1 - HUMAN_FACE_GROWTH[sex] * lack);
  return way * way * (3 - 2 * way) * (grown - adult);
}
