import type { IIntegral } from "./IIntegral";
import type { IPreparedVehicleRollGrid } from "./IPreparedVehicleRollGrid";
import type { IPreparedVehicleWheelRolls } from "./IPreparedVehicleWheelRolls";
import type { IVehicleRollGridInput } from "./IVehicleRollGridInput";
import { excess } from "./excess";
import { prepareDistance } from "./prepareDistance";
import { prepareIntegral } from "./prepareIntegral";
import { prepareIntegrals } from "./prepareIntegrals";
import { prepareReader } from "./prepareReader";
import { prepareStraightDistance } from "./prepareStraightDistance";

/** Bind a wheel's signed roll and covered distance from the same factors. */
export function prepareVehicleWheelRoll(
  grid: IPreparedVehicleRollGrid,
  factor: (state: IVehicleRollGridInput) => number,
): IPreparedVehicleWheelRolls {
  if (grid.straight) {
    const { start, end, trajectory } = grid;
    return {
      covered: prepareStraightDistance(grid),
      roll: {
        at: (t: number): number => trajectory.at(Math.min(end, Math.max(start, t))).progress,
        atSample: ({ progress }): number => progress,
        rate: (t: number): number => {
          if (t < start || t >= end) return 0;
          const { reverse, speed } = trajectory.at(t);
          return reverse ? -speed : speed;
        },
      },
    };
  }
  const roll: IIntegral = prepareIntegral();
  const covered: IIntegral = prepareIntegral();
  prepareIntegrals(grid, [roll, covered], (state, weight) => {
    const value: number = factor(state);
    roll.last += weight * excess(state, value, true);
    covered.last += weight * excess(state, Math.abs(value), false);
  });
  return {
    roll: prepareReader(grid, factor, true, roll),
    covered: prepareDistance(grid, (state) => Math.abs(factor(state)), covered),
  };
}
