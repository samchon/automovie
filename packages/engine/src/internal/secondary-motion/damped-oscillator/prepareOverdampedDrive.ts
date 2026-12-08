import { NO_DRIVE } from "./NO_DRIVE";
import type { OverdampedDrive } from "./OverdampedDrive";
import { meanDecayLoss } from "./meanDecayLoss";

/**
 * Integrate the real-pole response. The step is `(1 - slow - drift) / ω²`.
 * Its integral uses the loss of the mean slow exponential over the interval.
 */
export function prepareOverdampedDrive(
  squared: number,
  slowRate: number,
): (driven: boolean, ramped: boolean) => OverdampedDrive {
  return (driven: boolean, ramped: boolean): OverdampedDrive => {
    if (!driven) return (): readonly [number, number] => NO_DRIVE;
    return (
      t: number,
      slowTime: number,
      fastTime: number,
      drift: number,
    ): readonly [number, number] => {
      if (Math.abs(fastTime) > 0.125) {
        const step: number = (-Math.expm1(-slowTime) - drift) / squared;
        return [
          step,
          ramped
            ? (t * meanDecayLoss(slowTime) - slowRate * step) / squared
            : 0,
        ];
      }
      // Integrate the divided difference term by term near zero. With
      // |fastTime| ≤ 1/8, the first omitted step term is below 3e-19.
      let power: number = 1;
      let divided: number = 1;
      let term: number = 0.5;
      let step: number = term;
      let ramp: number = ramped ? term / 3 : 0;
      for (let n: number = 1; n <= 10; ++n) {
        power *= -slowTime;
        divided = -fastTime * divided + power;
        term /= n + 2;
        const contribution: number = divided * term;
        step += contribution;
        if (ramped) ramp += contribution / (n + 3);
      }
      return [t * (t * step), ramped ? t * (t * (t * ramp)) : 0];
    };
  };
}
