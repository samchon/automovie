import type { IAutoMovieVector3 } from "@automovie/interface";

type IPrepare = (
  state: dampedOscillator.IState,
  alpha: IAutoMovieVector3,
  beta: IAutoMovieVector3,
) => (t: number) => dampedOscillator.IState;

function assemble(
  x: readonly [number, number],
  y: readonly [number, number],
  z: readonly [number, number],
): dampedOscillator.IState {
  return {
    value: { x: x[0], y: y[0], z: z[0] },
    rate: { x: x[1], y: y[1], z: z[1] },
  };
}

/** The oscillatory or critical response basis. */
interface IResponse {
  c: number;
  s: number;
}

function prepareResponse(
  omega: number,
  zeta: number,
  decay: number,
): (t: number) => IResponse {
  if (zeta < 1) {
    const damped: number = omega * Math.sqrt(1 - zeta * zeta);
    return (t: number): IResponse => {
      const envelope: number = Math.exp(-decay * t);
      return {
        c: envelope * Math.cos(damped * t),
        s: (envelope * Math.sin(damped * t)) / damped,
      };
    };
  }
  return (t: number): IResponse => {
    const envelope: number = Math.exp(-omega * t);
    return { c: envelope, s: t * envelope };
  };
}

/** The free and driven response weights at a sample. */
interface IOverdampedResponse {
  value: number;
  rate: number;
  impulse: number;
  step: number;
  ramp: number;
}

/**
 * Bind the two real decay rates and the impulse response and its integrals.
 *
 * Compute the small root from the product of the roots (Higham, Accuracy and
 * Stability, 2nd ed., §1.8). Factor out ζ to avoid squaring it. Integrate the
 * impulse response once for a constant drive
 * and twice for a ramp (Niesen and Wright, Algorithm 919, §2).
 */
function prepareOverdamped(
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
    return (t: number): dampedOscillator.IState => {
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

type OverdampedDrive = (
  t: number,
  slowTime: number,
  fastTime: number,
  drift: number,
) => readonly [number, number];

/**
 * Integrate the real-pole response. The step is `(1 - slow - drift) / ω²`.
 * Its integral uses the loss of the mean slow exponential over the interval.
 */
function prepareOverdampedDrive(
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

const NO_DRIVE: readonly [number, number] = [0, 0];

/** `1 - (1 - exp(-x)) / x`, with its series near zero. */
function meanDecayLoss(x: number): number {
  if (Math.abs(x) > 0.125) return 1 + Math.expm1(-x) / x;
  let term: number = 0.5;
  let sum: number = term;
  for (let n: number = 3; n <= 12; ++n) {
    term *= -x / n;
    sum += term;
  }
  return x * sum;
}

export namespace dampedOscillator {
  /*
   * An oscillator's displacement and its rate.
   */
  export interface IState {
    /*
     * Displacement, metres.
     */
    value: IAutoMovieVector3;

    /*
     * Its rate, metres per second.
     */
    rate: IAutoMovieVector3;
  }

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
      return (t: number): dampedOscillator.IState => {
        const now: IResponse = response(t);
        return assemble(axisX(t, now), axisY(t, now), axisZ(t, now));
      };
    };
  }
}
