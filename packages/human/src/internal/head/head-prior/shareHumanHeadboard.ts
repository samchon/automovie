import type { HUMAN_HEADBOARD_MEANS } from "./HUMAN_HEADBOARD_MEANS";
import type { HumanHeadboardLandmark } from "./HumanHeadboardLandmark";

/** Mean share of the way from `a` to `b` at which `p` stands, forward on axis `0` or down on axis `1`. */
export function shareHumanHeadboard(
  mean: (typeof HUMAN_HEADBOARD_MEANS)[0 | 1], p: HumanHeadboardLandmark, a: HumanHeadboardLandmark, b: HumanHeadboardLandmark, axis: 0 | 1,
): number {
  return (mean[p][axis] - mean[a][axis]) / (mean[b][axis] - mean[a][axis]);
}
