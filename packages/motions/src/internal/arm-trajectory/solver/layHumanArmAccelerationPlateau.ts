import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";

/**
 * Redistribute a joint arc's acceleration across a symmetric plateau.
 * Only the free interior changes. The layout's shared rates at the two
 * boundaries carry through to adjacent intervals. The caller projects
 * the resulting Hermite rates and checks the entire played polynomial.
 */
export function layHumanArmAccelerationPlateau(
  times: readonly number[],
  from: number,
  to: number,
  x: number[][][],
  rates: IHumanArmTrajectoryKnotRates,
): void {
  const start = times[from]!;
  const span = times[to]! - start;
  const h = 1 / (to - from);
  // Write the first half in units of total travel and time. During the
  // first mean station the acceleration rises as 1 - (1-t)(1-2t)^2.
  // Among 1 - (1-t)(1-bt)^2, b=2 minimises the integrated deficit
  // 1/2 - b/3 + b²/12 without exceeding unit acceleration. The final
  // station before the midpoint subtracts t³ to meet zero acceleration.
  // Integrate twice and normalise the half displacement to 1/2.
  const scale = 0.5 / (1 / 8 - h / 12 - h * h / 60);
  for (let k = from + 1; k < to; ++k) {
    const fraction = (times[k]! - start) / span;
    const u = Math.min(fraction, 1 - fraction);
    const t = Math.min(1, u / h);
    const run = Math.max(0, u - h);
    const ramp = Math.max(0, (u - 0.5 + h) / h);
    const p = scale * (
      h * h * (5 * t ** 3 / 6 - 2 * t ** 4 / 3 + t ** 5 / 5) +
      5 * h * run / 6 + run * run / 2 - h * h * ramp ** 5 / 20
    );
    const v = scale * (
      h * (5 * t * t / 2 - 8 * t ** 3 / 3 + t ** 4) + run - h * ramp ** 4 / 4
    ) / span;
    const a = scale * (5 * t - 8 * t * t + 4 * t ** 3 - ramp ** 3) /
      (span * span);
    const rising = fraction < 0.5;
    for (const [arm, rows] of x.entries()) {
      const first = rows[from]!;
      const last = rows[to]!;
      for (let j = 0; j < first.length; ++j) {
        const delta = last[j]! - first[j]!;
        rows[k]![j] = first[j]! + (rising ? p : 1 - p) * delta;
        rates.velocities[arm]![k]![j] = v * delta;
        rates.accelerations[arm]![k]![j] = (rising ? a : -a) * delta;
      }
    }
  }
}
