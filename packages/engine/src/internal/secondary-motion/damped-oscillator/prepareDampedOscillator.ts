import type { IPrepare } from "./IPrepare";
import { prepareOverdamped } from "./prepareOverdamped";
import type { IResponse } from "./IResponse";
import { prepareResponse } from "./prepareResponse";
import type { IState as IDampedOscillatorState } from "./IState";
import { assemble } from "./assemble";

/**
 * Prepare the exact state of `x'' + 2ζω x' + ω² x = α + β t` per axis.
 *
 * Bind the spring first, then the start state and drive for each interval.
 * The reader takes seconds from the interval start. A linear drive uses the
 * triangle hold of Franklin, Powell and Workman (1998, 3rd ed., ch. 6).
 */
export function prepareDampedOscillator(omega: number, zeta: number): IPrepare {
  const squared: number = omega * omega;
  if (zeta > 1) return prepareOverdamped(omega, zeta, squared);
  const decay: number = zeta * omega;
  const twice: number = 2 * decay;
  const response: (t: number) => IResponse = prepareResponse(
    omega,
    zeta,
    decay,
  );
  const prepareAxis = (
    x0: number,
    v0: number,
    a: number,
    b: number,
  ): ((t: number, response: IResponse) => readonly [number, number]) => {
    const slope: number = b / squared;
    const offset: number = (a - twice * slope) / squared;
    const free: number = x0 - offset;
    const drift: number = v0 - slope;
    const pushed: number = drift + decay * free;
    const pulled: number = squared * free + decay * drift;
    return (t: number, { c, s }: IResponse): readonly [number, number] => [
      offset + slope * t + c * free + s * pushed,
      slope + c * drift - s * pulled,
    ];
  };
  return (state, alpha, beta) => {
    const axisX = prepareAxis(state.value.x, state.rate.x, alpha.x, beta.x);
    const axisY = prepareAxis(state.value.y, state.rate.y, alpha.y, beta.y);
    const axisZ = prepareAxis(state.value.z, state.rate.z, alpha.z, beta.z);
    return (t: number): IDampedOscillatorState => {
      const now: IResponse = response(t);
      return assemble(axisX(t, now), axisY(t, now), axisZ(t, now));
    };
  };
}
