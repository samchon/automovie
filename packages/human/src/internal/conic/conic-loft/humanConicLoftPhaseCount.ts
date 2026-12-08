import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { HUMAN_LOFT_STATIONS_BODY_PITCH_MM } from "../../loft-sampling/loft-stations/HUMAN_LOFT_STATIONS_BODY_PITCH_MM";

/**
 * Existing phase-density count, independent of scalar-source construction.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Keeps the original minimum48 and multiple8 rule from actual girth, pitch, phase and the finest relief columns.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure Ordinary and invocation-owned sources call one phase-count formula.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Sampling inputs change only sampling, never scalar controls or source domains.
 * @evidence contracts/development/common.md#meaningful-documentation Girth/pitch use physical mm and phase windows use radians.
 * @evidence contracts/development/implementation.md#efficient-algorithms One linear relief-window pass, with no family or loft reconstruction.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work This pure count has no work across calls to coordinate.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains nothing.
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
