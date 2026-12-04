import type { IAutoMovieMotionHumanForce } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * The constant horizontal pull that breaks a base at a declared instant.
 *
 * The pull is `F = e M ω² / (e^{ωT} - 1)`, at which the extrapolated centre
 * reaches the base's edge `e` at `T`.
 *
 * Use it to choose the force `pull` takes so a base breaks on a beat;
 * `unbalance` does this from a partner where the performance places it.
 *
 * Refuses with `parameter` when the mass, the frequency, the edge or the
 * instant is not positive, naming the first at fault. Skill and seed change
 * nothing.
 *
 * @param props The partner's mass, its eigenfrequency, the base's extent
 *   along the pull and the instant.
 * @returns Newtons.
 */
export function solveHumanForceBreakingLoad(
  props: IAutoMovieMotionHumanForce.IBreakingProps,
): number {
  const { mass, frequency, edge, duration: seconds } = props;
  const positive: readonly {
    axis: string;
    value: number;
    unit: string;
  }[] = [
    { axis: "mass", value: mass, unit: "kg" },
    { axis: "frequency", value: frequency, unit: "1/s" },
    { axis: "edge", value: edge, unit: "m" },
    { axis: "seconds", value: seconds, unit: "s" },
  ];
  for (const { axis, value, unit } of positive)
    if (value <= 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis,
        value,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit,
          open: "minimum",
        },
        reason: `a pull breaks a base only with a positive ${axis}`,
        fix: `give a positive ${axis}`,
      });
  return (
    (edge * mass * frequency * frequency) / Math.expm1(frequency * seconds)
  );
}
