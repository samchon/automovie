import type { IAutoMovieGaitTable } from "@automovie/interface";
import type { ILeggedTableReading } from "./ILeggedTableReading";
import { LEGGED_TOGETHER } from "./LEGGED_TOGETHER";
import { limb } from "./limb";
import { readLeggedTableGait } from "./readLeggedTableGait";
import { wrapLeggedTablePhase } from "./wrapLeggedTablePhase";

/**
 * Whether a gait is leaded: Hildebrand's asymmetrical gait, whose fore or
 * hind pair does not land half a stride apart.
 */
export function readLeggedTableLead<Gait extends string, Effector extends string>(
  reading: ILeggedTableReading<Gait, Effector>,
  name: Gait,
): boolean {
  if (!reading.quadruped) return false;
  const phases: Readonly<Record<Effector, number>> = readLeggedTableGait(
    reading,
    name,
  ).phases;
  return (["fore", "hind"] as const).some(
    (pair: "fore" | "hind"): boolean => {
      const left: IAutoMovieGaitTable.ILimb<Effector, string> = limb(
        reading,
        pair,
        "left",
      );
      const right: IAutoMovieGaitTable.ILimb<Effector, string> = limb(
        reading,
        pair,
        "right",
      );
      const apart: number = wrapLeggedTablePhase(
        phases[right.effector] - phases[left.effector],
      );
      return Math.abs(apart - 0.5) > LEGGED_TOGETHER;
    },
  );
}
