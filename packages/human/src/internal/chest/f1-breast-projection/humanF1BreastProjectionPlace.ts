import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { HUMAN_F1_BREAST_PROJECTION_PARAMS } from "../../../generation/f1/HUMAN_F1_BREAST_PROJECTION_PARAMS";
import type { IHumanBreastAttachmentParams } from "../../trunk-connections/breast-projection/IHumanBreastAttachmentParams";
import { placeHumanBreastMound } from "../../trunk-connections/breast-projection/placeHumanBreastMound";

/** Delegate F1 breast mound placement to `placeHumanBreastMound`. */
export function humanF1BreastProjectionPlace(
  family: IAutoMovieHumanConicLoft.IFamily,
  rail: number,
  advance: number,
  params: Pick<
    IHumanBreastAttachmentParams,
    "proximalTaperShare" | "proximalPitchMm"
  > = HUMAN_F1_BREAST_PROJECTION_PARAMS.attachment,
): IAutoMovieHumanConicLoft.IFamily {
  return placeHumanBreastMound(family, rail, advance, params);
}
