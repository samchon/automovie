import type { HumanMeasureName } from "../../measure-estimate/HumanMeasureName";
import type { IHumanMeasureEstimate } from "../../measure-estimate/IHumanMeasureEstimate";
import { estimateHumanMeasures } from "../../measure-estimate/estimateHumanMeasures";
import type { IHumanLegHeights } from "../IHumanLegHeights";
import { HUMAN_LEG_BONES_HIP } from "../leg-bones/HUMAN_LEG_BONES_HIP";
import { HUMAN_LEG_BONES_KNEE } from "../leg-bones/HUMAN_LEG_BONES_KNEE";

/**
 * Tell the heights of the hip and the knee from the landmarks a tape can find: the
 * crotch for the hip, the middle of the kneecap for the knee.
 *
 * Each centre stands over its landmark as far as in the average adult of the sex, in
 * proportion to the stature. So a longer or a shorter leg of one stature carries its
 * joints with it. The flesh of a heavy person lowers the landmark and not the bone, so
 * the part that the survey ascribes to the mass at that stature is taken out.
 */
export function humanLegHeightsOf({
  sex,
  stature,
  mass,
  crotch,
  midpatella,
}: IHumanLegHeights.IInput): IHumanLegHeights.IOutput {
  const average: Estimate = estimateHumanMeasures({}, sex);
  const usual: Estimate = estimateHumanMeasures({ stature }, sex);
  const heavy: Estimate = estimateHumanMeasures({ stature, mass }, sex);
  function height(
    landmark: number,
    share: number,
    read: (estimate: Estimate) => number,
  ): number {
    const flesh: number = read(heavy) - read(usual);
    const over: number = share - read(average) / average.stature.value;
    return landmark - flesh + over * stature;
  }
  return {
    hip: height(
      crotch,
      HUMAN_LEG_BONES_HIP,
      ({ inseam, ankleHeight }: Estimate): number =>
        inseam.value + ankleHeight.value,
    ),
    knee: height(
      midpatella,
      HUMAN_LEG_BONES_KNEE,
      ({ midpatellaHeight }: Estimate): number => midpatellaHeight.value,
    ),
  };
}

type Estimate = Readonly<Record<HumanMeasureName, IHumanMeasureEstimate>>;
