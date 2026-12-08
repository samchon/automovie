import type { IAutoMovieConstructionPortLoop } from "@automovie/interface";

import { HUMAN_F1_BREAST_PROJECTION_PARAMS } from "../../../generation/f1/HUMAN_F1_BREAST_PROJECTION_PARAMS";
import { buildHumanBreastProjectionWindow } from "../../trunk-connections/breast-projection/buildHumanBreastProjectionWindow";

/** Delegate F1 breast radial fade window to `buildHumanBreastProjectionWindow`. */
export function humanF1BreastProjectionWindow(
  loop: IAutoMovieConstructionPortLoop,
  margin: number = HUMAN_F1_BREAST_PROJECTION_PARAMS.margin,
): (s: number, t: number) => number {
  return buildHumanBreastProjectionWindow(loop, margin);
}
