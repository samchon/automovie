import type { IPrepare } from "./IPrepare";
import { prepareOverdampedDrive } from "./prepareOverdampedDrive";
import type { IOverdampedResponse } from "./IOverdampedResponse";
import type { IState as IDampedOscillatorState } from "./IState";
import { assemble } from "./assemble";

/**
 * Bind the two real decay rates and the impulse response and its integrals.
 *
 * Compute the small root from the product of the roots (Higham, Accuracy and
 * Stability, 2nd ed., §1.8). Factor out ζ to avoid squaring it. Integrate the
 * impulse response once for a constant drive
 * and twice for a ramp (Niesen and Wright, Algorithm 919, §2).
 */
export function prepareOverdamped(
  omega: number,
  zeta: number,
  squared: number,
): IPrepare {
  const split: number = Math.sqrt(((zeta - 1) / zeta) * (1 + 1 / zeta));
  const fastFactor: number = 1 + split;
  const slowRate: number = omega / fastFactor / zeta;
  const gapFactor: number = 2 * split;
  const inverseGap: number = 1 / gapFactor / zeta / omega;
  const decay: number = zeta * omega;
  const clock: (t: number) => number =
    decay === Infinity
      ? (t: number): number => omega * t * zeta
      : (t: number): number => decay * t;
  const prepareDrive = prepareOverdampedDrive(squared, slowRate);
  const prepareAxis = (x: number, v: number, a: number, b: number) => {
    const force: number = a - squared * x;
    return ({
      value,
      rate,
      impulse,
      step,
      ramp,
    }: IOverdampedResponse): readonly [number, number] => [
      value * x + impulse * v + step * a + ramp * b,
      impulse * force + rate * v + step * b,
    ];
  };
  return (state, alpha, beta) => {
    const axisX = prepareAxis(state.value.x, state.rate.x, alpha.x, beta.x);
    const axisY = prepareAxis(state.value.y, state.rate.y, alpha.y, beta.y);
    const axisZ = prepareAxis(state.value.z, state.rate.z, alpha.z, beta.z);
    const ramped: boolean = beta.x !== 0 || beta.y !== 0 || beta.z !== 0;
    const driven: boolean =
      ramped || alpha.x !== 0 || alpha.y !== 0 || alpha.z !== 0;
    const drive = prepareDrive(driven, ramped);
    return (t: number): IDampedOscillatorState => {
      const slowTime: number = slowRate * t;
      const scaledTime: number = clock(t);
      const fastTime: number = scaledTime * fastFactor;
      const gapTime: number = scaledTime * gapFactor;
      const slow: number = Math.exp(-slowTime);
      const fast: number = Math.exp(-fastTime);
      const impulse: number =
        Math.abs(gapTime) <= 1
          ? slow * t * (gapTime === 0 ? 1 : -Math.expm1(-gapTime) / gapTime)
          : (slow - fast) * inverseGap;
      const drift: number = slowRate * impulse;
      const [step, ramp] = drive(t, slowTime, fastTime, drift);
      const response: IOverdampedResponse = {
        value: slow + drift,
        rate: fast - drift,
        impulse,
        step,
        ramp,
      };
      return assemble(axisX(response), axisY(response), axisZ(response));
    };
  };
}
