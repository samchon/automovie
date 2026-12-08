import type { IAutoMovieViewPart } from "@automovie/interface";

import { HUMAN_F1_BREAST_PROJECTION_PARAMS } from "../../../generation/f1/HUMAN_F1_BREAST_PROJECTION_PARAMS";
import type { IHumanBreastAttachmentParams } from "../../trunk-connections/breast-projection/IHumanBreastAttachmentParams";
import { carryHumanBreastMound } from "../../trunk-connections/breast-projection/carryHumanBreastMound";

/** Delegate F1 breast mound carry to `carryHumanBreastMound`. */
export function humanF1BreastProjectionCarry(
  part: IAutoMovieViewPart,
  rail: number,
  advance: number,
  params: Pick<
    IHumanBreastAttachmentParams,
    "proximalTaperShare" | "proximalPitchMm"
  > = HUMAN_F1_BREAST_PROJECTION_PARAMS.attachment,
): IAutoMovieViewPart {
  return carryHumanBreastMound(part, rail, advance, params);
}
