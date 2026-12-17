import type { IAutoMovieGaitLimb } from "@automovie/interface";

import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { prepareGaitPhaseEase } from "./prepareGaitPhaseEase";

/**
 * Prepare one gait row's clinical-axis angle in degrees by cycle time in
 * seconds. Stance sweeps +amplitude to -amplitude, swing returns, phase offsets
 * the wrapped cycle and neutral shifts both halves; optional easing shapes each
 * half.
 */
export function prepareGaitLimbFlexion(
  limb: IAutoMovieGaitLimb,
  period: number,
): (t: number) => number {
  if (period <= 0) throw new Error("gait period must be positive");
  if (limb.duty <= 0) throw new Error("gait limb duty must be in (0, 1)");
  if (limb.duty >= 1) throw new Error("gait limb duty must be in (0, 1)");

  const { duty, phase, amplitude }: IAutoMovieGaitLimb = limb;
  const neutral: number = limb.neutral ?? 0;
  const swinging: number = 1 - duty;
  const stance: (u: number) => number = prepareGaitPhaseEase(
    limb.stanceEasing,
    limb.stanceBezier,
  );
  const swing: (u: number) => number = prepareGaitPhaseEase(
    limb.swingEasing,
    limb.swingBezier,
  );
  return (t: number): number => {
    const u: number = positiveModulo(t / period + phase, 1);
    return (
      neutral +
      (u < duty
        ? amplitude * (1 - 2 * stance(u / duty))
        : -amplitude + 2 * amplitude * swing((u - duty) / swinging))
    );
  };
}
