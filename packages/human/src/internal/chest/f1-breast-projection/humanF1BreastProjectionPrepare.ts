import type {
  IAutoMovieHumanF1,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { AutoMovieHumanF1BreastProjection } from "../../../generation/f1/AutoMovieHumanF1BreastProjection";
import { HUMAN_F1_BREAST_PROJECTION_PARAMS } from "../../../generation/f1/HUMAN_F1_BREAST_PROJECTION_PARAMS";
import type { IHumanBreastProjectionParams } from "../../trunk-connections/breast-projection/IHumanBreastProjectionParams";
import { prepareHumanBreastProjection } from "../../trunk-connections/breast-projection/prepareHumanBreastProjection";

/** Delegate F1 breast projection preparation to `prepareHumanBreastProjection`. */
export function humanF1BreastProjectionPrepare(
  original: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
  params: Pick<
    IHumanBreastProjectionParams,
    "margin" | "netStationMm" | "netPhaseRad"
  > = HUMAN_F1_BREAST_PROJECTION_PARAMS,
): AutoMovieHumanF1BreastProjection.IPrepared {
  return prepareHumanBreastProjection(original, originals, params);
}
