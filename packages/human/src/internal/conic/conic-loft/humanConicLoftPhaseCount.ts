import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { HUMAN_LOFT_STATIONS_BODY_PITCH_MM } from "../../loft-sampling/loft-stations/HUMAN_LOFT_STATIONS_BODY_PITCH_MM";

/**
 * Existing phase-density count, independent of scalar-source construction.
 */
export function humanConicLoftPhaseCount(
  family: Pick<
    IAutoMovieHumanConicLoft.IFamily,
    "pitch" | "phase" | "reliefs"
  >,
  girth: number,
): number {
  const finest: number = Math.min(
    family.phase ?? Infinity,
    ...(family.reliefs ?? []).map(
      (relief: IAutoMovieLoftRelief): number =>
        (relief.phases.end - relief.phases.start) / (relief.columns - 3),
    ),
  );
  return Math.max(
    48,
    8 *
      Math.ceil(
        Math.max(
          girth / (family.pitch ?? HUMAN_LOFT_STATIONS_BODY_PITCH_MM),
          (2 * Math.PI) / finest,
        ) / 8,
      ),
  );
}
