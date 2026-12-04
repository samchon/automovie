import type { IAutoMovieGaitTable } from "@automovie/interface";
import { AutoMovieArchetypeQuadrupedGait } from "../../../animals/AutoMovieArchetypeQuadrupedGait";
import type { AutoMovieArchetypeQuadrupedLocomotion } from "../../../animals/AutoMovieArchetypeQuadrupedLocomotion";

import { refuse } from "./refuse";
import { positive } from "./positive";

/**
   * Convert required authored seconds to common gait rows, retaining named walk
   * construction proxies.
   */
export function authored(
  clocks: readonly AutoMovieArchetypeQuadrupedLocomotion.IClock[],
  phases: AutoMovieArchetypeQuadrupedGait.IGait["phases"],
  pose: AutoMovieArchetypeQuadrupedGait.IGait,
  gait: AutoMovieArchetypeQuadrupedGait.Gait,
): AutoMovieArchetypeQuadrupedGait.IGait {
  if (clocks.length === 0)
    refuse(`${gait}.rows`, clocks, "supply at least one authored clock");
  const rows: IAutoMovieGaitTable.IRow[] = Array.from(
    clocks,
    (clock: AutoMovieArchetypeQuadrupedLocomotion.IClock, index: number): IAutoMovieGaitTable.IRow => {
      const axis: string = `${gait}.rows[${index}]`;
      positive(clock.hindStance, `${axis}.hindStance`);
      return {
        speed: clock.speed,
        stride: clock.stride,
        deviation: 0,
        stance: clock.foreStance,
        hindStance: clock.hindStance,
      };
    },
  );
  return {
    ...pose,
    rows,
    phases,
    change: { type: "speed", speed: rows[0]!.speed },
  };
}
