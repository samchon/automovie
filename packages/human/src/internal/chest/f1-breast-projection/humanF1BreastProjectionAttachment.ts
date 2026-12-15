import type { AutoMovieHumanF1BreastProjection } from "../../native-body/f1/AutoMovieHumanF1BreastProjection";
import { HUMAN_F1_BREAST_PROJECTION_PARAMS } from "../../native-body/f1/HUMAN_F1_BREAST_PROJECTION_PARAMS";
import type { IHumanBreastProjectionParams } from "../../trunk-connections/breast-projection/IHumanBreastProjectionParams";
import { planHumanBreastAttachment } from "../../trunk-connections/breast-projection/planHumanBreastAttachment";

/** Delegate F1 mammary attachment planning to `planHumanBreastAttachment`. */
export function humanF1BreastProjectionAttachment(
  original: AutoMovieHumanF1BreastProjection.IAttachment,
  current: AutoMovieHumanF1BreastProjection.IAttachment,
  underbust: number,
  params: Pick<
    IHumanBreastProjectionParams,
    "margin" | "netStationMm" | "netPhaseRad" | "attachment"
  > = HUMAN_F1_BREAST_PROJECTION_PARAMS,
): ReturnType<typeof planHumanBreastAttachment> {
  return planHumanBreastAttachment(original, current, underbust, params);
}
