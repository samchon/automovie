import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The exact state of an isotropic damped harmonic oscillator
 * `x'' + 2ζω x' + ω² x = α + β τ` after `τ` seconds from `(x0, v0)`, per axis.
 *
 * A linear input has the particular solution `A + B τ` with `B = β / ω²` and
 * `A = (α - 2ζω B) / ω²`; the rest `(x0 - A, v0 - B)` decays as the free
 * oscillator does, `x_h = C x0' + S (v0' + ζω x0')` and
 * `v_h = C v0' - S (ω² x0' + ζω v0')`, where `C` and `S` carry the decay: under
 * damping `C = e^(-ζωτ) cos ω_d τ`, `S = e^(-ζωτ) sin(ω_d τ) / ω_d` with
 * `ω_d = ω sqrt(1 - ζ²)`; at critical damping `C = e^(-ωτ)`, `S = τ e^(-ωτ)`;
 * over it the two real exponents `-ζω ± ω_h`, `ω_h = ω sqrt(ζ² - 1)`, are kept
 * apart so a long coast never forms `cosh` times a vanishing decay. The
 * response of a piecewise-linear input is the triangle-hold equivalent of the
 * continuous system (Franklin, Powell and Workman, Digital Control of Dynamic
 * Systems, 3rd ed., 1998, ch. 6), exact for every step length, so the
 * oscillator neither drifts nor loses stability with the knot spacing.
 */
export function dampedOscillator(
  state: dampedOscillator.IState,
  alpha: IAutoMovieVector3,
  beta: IAutoMovieVector3,
  omega: number,
  zeta: number,
  tau: number,
): dampedOscillator.IState {
  const decay: number = zeta * omega;
  let c: number;
  let s: number;
  if (zeta < 1) {
    const damped: number = omega * Math.sqrt(1 - zeta * zeta);
    const envelope: number = Math.exp(-decay * tau);
    c = envelope * Math.cos(damped * tau);
    s = (envelope * Math.sin(damped * tau)) / damped;
  } else if (zeta === 1) {
    const envelope: number = Math.exp(-omega * tau);
    c = envelope;
    s = tau * envelope;
  } else {
    const split: number = omega * Math.sqrt(zeta * zeta - 1);
    const slow: number = Math.exp((split - decay) * tau);
    const fast: number = Math.exp((-split - decay) * tau);
    c = (slow + fast) / 2;
    s = (slow - fast) / (2 * split);
  }
  const squared: number = omega * omega;
  function axis(
    x0: number,
    v0: number,
    a: number,
    b: number,
  ): readonly [number, number] {
    const slope: number = b / squared;
    const offset: number = (a - 2 * decay * slope) / squared;
    const free: number = x0 - offset;
    const drift: number = v0 - slope;
    return [
      offset + slope * tau + c * free + s * (drift + decay * free),
      slope + c * drift - s * (squared * free + decay * drift),
    ];
  }
  const x: readonly [number, number] = axis(
    state.value.x,
    state.rate.x,
    alpha.x,
    beta.x,
  );
  const y: readonly [number, number] = axis(
    state.value.y,
    state.rate.y,
    alpha.y,
    beta.y,
  );
  const z: readonly [number, number] = axis(
    state.value.z,
    state.rate.z,
    alpha.z,
    beta.z,
  );
  return {
    value: { x: x[0], y: y[0], z: z[0] },
    rate: { x: x[1], y: y[1], z: z[1] },
  };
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
}
