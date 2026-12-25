import type {
  IAutoMovieStagedCurve,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";

/**
 * One curve along a way with the limits that are given and none for the others.
 *
 * A track names one limit of a rig, so a curve with several limits stands once for each.
 */
export function limitTrack(
  curve: IAutoMovieStagedCurve,
  limits: Partial<Record<"speed" | "acceleration" | "braking", number>>,
  limit: IAutoMovieStagingOpponentLimit | null,
): AutoMovieKinematicsPathTiming.ITrack {
  return {
    curve,
    speed: limits.speed ?? null,
    acceleration: limits.acceleration ?? null,
    braking: limits.braking ?? null,
    jerk: null,
    limit,
  };
}
