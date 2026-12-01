import type { IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";

import { physicalInertiaFactor } from "../../../physics/internal/physicalInertiaFactor";
import type { AutoMovieEngineMotionAirborneRotation } from "../../AutoMovieEngineMotionAirborneRotation";
import { AirborneShapeInertia } from "./AirborneShapeInertia";
import type { IAirborneConstantShape } from "./IAirborneConstantShape";
import type { IAirborneOwnedInstant } from "./IAirborneOwnedInstant";
import { releaseAirborneInstant } from "./releaseAirborneInstant";

/*
 * The history of one fixed root-frame tensor with zero relative momentum.
 *
 * Numeric-only construction prevents the returned reader retaining any FK or
 * mass input scope. Each query issues fresh mutable data, so editing a previous
 * result cannot change any future history value. Clear ends this native
 * observation/invariant epoch; the remaining reader still issues the same fixed
 * values without restarting that observation.
 */
export function AirborneConstantShapeHistory(
  matrix: number[][],
  span: AutoMovieEngineMotionAirborneRotation.IConstantSpan | undefined,
  statistics: AutoMovieEngineMotionAirborneRotation.IStatistics | undefined,
): AutoMovieEngineMotionAirborneRotation.ICachedHistory {
  if (statistics !== undefined) statistics.factorizations++;
  const state: IAirborneConstantShape = {
    matrix,
    span: span === undefined ? undefined : { ...span },
    active: true,
    statistics,
    factor: physicalInertiaFactor(matrix),
  };
  const issued: IAirborneOwnedInstant[] = [];
  const query: IAutoMovieIntegrateAirborneRotation.IHistory = (
    _seconds: number,
  ): IAutoMovieIntegrateAirborneRotation.IInstant => {
    if (state.statistics !== undefined) state.statistics.queries++;
    const instant: IAirborneOwnedInstant = AirborneShapeInertia(
      matrix,
      { x: 0, y: 0, z: 0 },
      state.statistics,
    );
    issued.push(instant);
    return instant;
  };
  return Object.assign(query, {
    native: true as const,
    constantState: state,
    clear: (): void => {
      for (const instant of issued) releaseAirborneInstant(instant);
      issued.length = 0;
      state.factor = undefined;
      state.active = false;
      state.statistics = undefined;
    },
  });
}
