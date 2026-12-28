import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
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
  legs,
}: IHumanLegHeights.IInput): Record<"left" | "right", IHumanLegHeights.IOutput> {
  const average = (name: "stature" | Level): number => HUMAN_MEASURE_TABLE[sex][name][0]!;
  const [usual, heavy]: readonly Read[] = [{ stature }, { stature, mass }].map(
    (known): Read => {
      const estimate = estimateHumanMeasures(
        known,
        sex,
        undefined,
        undefined,
        LEVELS,
      );
      return (name) => estimate[name].value;
    },
  );
  /** How far a centre stands over its landmark. */
  function over(share: number, height: (read: Read) => number): number {
    const flesh: number = height(heavy!) - height(usual!);
    return (share - height(average) / average("stature")) * stature - flesh;
  }
  const hip: number = over(
    HUMAN_LEG_BONES_HIP,
    (read) => read("inseam") + read("ankleHeight"),
  );
  const knee: number = over(HUMAN_LEG_BONES_KNEE, (read) =>
    read("midpatellaHeight"),
  );
  const leg = (
    { crotch, midpatella }: IHumanLegHeights.ILandmarks,
  ): IHumanLegHeights.IOutput =>
    ({ hip: crotch + hip, knee: midpatella + knee });
  return { left: leg(legs.left), right: leg(legs.right) };
}

const LEVELS = ["inseam", "ankleHeight", "midpatellaHeight"] as const;
type Level = typeof LEVELS[number];
type Read = (name: Level) => number;
