import type { IAutoMovieMotionTrajectory } from "@automovie/interface";
import type { IIntegral } from "./IIntegral";
import type { IPreparedVehicleRoll } from "./IPreparedVehicleRoll";
import type { IPreparedVehicleRollGrid } from "./IPreparedVehicleRollGrid";
import type { IQuadrature } from "./IQuadrature";
import type { IVehicleRollGridInput } from "./IVehicleRollGridInput";
import type { IVehicleRollSample } from "./IVehicleRollSample";
import { excess } from "./excess";
import { sign } from "./sign";

export function prepareReader(
  grid: IPreparedVehicleRollGrid,
  factor: (state: IVehicleRollGridInput) => number,
  signed: boolean,
  { prefixes, last: fixedEnd }: IIntegral,
): IPreparedVehicleRoll {
  const { trajectory, start, end } = grid;
  function atSample(sample: IVehicleRollSample): number {
    const before: number =
      (signed ? sample.progress : sample.distance) + prefixes[sample.piece]!;
    // The clamped end reuses the last piece's exact quadrature.
    const remaining: number = sample.terminal
      ? fixedEnd
      : integrate(sample, factor, signed);
    return before + remaining;
  }
  function at(t: number): number {
    return atSample(grid.sample(t));
  }
  return {
    at,
    atSample,
    rate: (t: number): number => {
      if (t < start || t >= end) return 0;
      const state: IAutoMovieMotionTrajectory.IState = trajectory.at(t);
      return sign(state, signed) * state.speed * factor(state);
    },
  };
}

function integrate(
  { nodes, half }: IQuadrature,
  factor: (state: IVehicleRollGridInput) => number,
  signed: boolean,
): number {
  let total: number = 0;
  for (const { state, weight } of nodes)
    total += weight * excess(state, factor(state), signed);
  return total * half;
}
