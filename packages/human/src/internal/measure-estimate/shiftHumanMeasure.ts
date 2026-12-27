import type { AutoMovieHumanSex } from "@automovie/interface";

import { HUMAN_FACE_GROWTH } from "./HUMAN_FACE_GROWTH";
import { HUMAN_HEIGHT_GROWTH } from "./HUMAN_HEIGHT_GROWTH";
import { HUMAN_MEASURE_EDGE } from "./HUMAN_MEASURE_EDGE";
import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "./HumanMeasureName";

/** Share of the adult stature over which the surveys of growth take over from that of the adults, so that they hold alone at eight years. ESTIMATE. */
const PASSAGE: number = 0.1;

/**
 * How far the mean of a measure lies from the line of the adults for a person shorter than any of them, in millimetres.
 *
 * Among adults the face is hardly narrower with a smaller stature, but a face that is still growing is. The girth of the head needs no such
 * shift: from three years on the line of the adults runs within 1.5 % of the same survey of growth. A head that is nearly grown on a small
 * body takes its height from the trunk, so the shoulders of a child lie lower than the line of the adults puts them.
 *
 * ESTIMATE: no survey took the side neck point of children. It lies under cervicale by the adults' share of the stature.
 *
 * @param stature The person's stature in millimetres, where it is known.
 */
export function shiftHumanMeasure(name: HumanMeasureName, sex: AutoMovieHumanSex, stature: number | undefined): number {
  const measured: HumanMeasureName = name === "sideNeckPointHeight" ? "cervicaleHeight" : name;
  const height: readonly [share: number, added: number] | undefined = HUMAN_HEIGHT_GROWTH[measured];
  if ((!height && name !== "faceWidth") || stature === undefined) return 0;
  const [middle, run, ...links]: readonly number[] = HUMAN_MEASURE_TABLE[sex].stature;
  const [mean, spread, ...ties]: readonly number[] = HUMAN_MEASURE_TABLE[sex][name];
  const lack: number = 1 - stature / middle!;
  const way: number = Math.min(1, (lack - (HUMAN_MEASURE_EDGE[sex] * run!) / middle!) / PASSAGE);
  if (way <= 0) return 0;
  const shared: number = ties.reduce((sum, tie, i) => sum + tie * links[i]!, 0);
  const adult: number = mean! + (shared * spread! * (stature - middle!)) / run!;
  const under: number = (HUMAN_MEASURE_TABLE[sex][measured][0]! - mean!) * stature / middle!;
  const grown: number = height ? height[0] * stature + height[1] - under : mean! * (1 - HUMAN_FACE_GROWTH[sex] * lack);
  return way * way * (3 - 2 * way) * (grown - adult);
}
