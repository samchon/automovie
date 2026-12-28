import { HUMAN_ANKLE_REACH } from "./HUMAN_ANKLE_REACH";
import type { IHumanLimbForm } from "./IHumanLimbForm";

/** Keep the dive within four fifths of the ankle height, in lengths of the upright shank. */
export function scaleHumanAnkle(
  height: number,
  shank: number,
): IHumanLimbForm.IReach {
  const { to, tip, band } = HUMAN_ANKLE_REACH;
  const span: number = Math.min(to - 2, 0.8 * height / shank);
  if (span === to - 2) return HUMAN_ANKLE_REACH;
  const scale: number = span / (to - 2);
  return {
    ...HUMAN_ANKLE_REACH,
    tip: 2 + (tip! - 2) * scale,
    to: 2 + span,
    band: {
      ...band!,
      from: 2 + (band!.from - 2) * scale,
      to: 2 + (band!.to - 2) * scale,
    },
  };
}
