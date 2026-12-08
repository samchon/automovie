import type {
  IAutoMovieConstructionPortLoop,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { HUMAN_F1_BREAST_PROJECTION_PARAMS } from "../../../generation/f1/HUMAN_F1_BREAST_PROJECTION_PARAMS";
import { buildHumanBreastProjectionNet } from "../../trunk-connections/breast-projection/buildHumanBreastProjectionNet";

/** Delegate F1 breast relief net sampling to `buildHumanBreastProjectionNet`. */
export function humanF1BreastProjectionNet(
  name: string,
  loop: IAutoMovieConstructionPortLoop,
  field: (s: number, t: number) => number,
  margin: number = HUMAN_F1_BREAST_PROJECTION_PARAMS.margin,
  floor: number = -Infinity,
): IAutoMovieLoftRelief {
  return buildHumanBreastProjectionNet(
    name,
    loop,
    field,
    HUMAN_F1_BREAST_PROJECTION_PARAMS,
    margin,
    floor,
  );
}
