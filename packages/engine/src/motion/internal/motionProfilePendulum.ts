import type {
  IAutoMovieMotionProfile,
  IAutoMovieMotionProfilePendulum,
} from "@automovie/interface";

import { AutoMovieEngineEllipticFunctions } from "../../math/AutoMovieEngineEllipticFunctions";
import { AutoMovieEngineGravity } from "../../physics/AutoMovieEngineGravity";

/*
 * The rigid pendulum `θ'' = -ω^2 sin θ` released at rest from `θ0`, solved
 * exactly at any amplitude below the inverted balance.
 *
 * With `k = sin(θ0 / 2)` and parameter `m = k^2`, the solution is `sin(θ / 2)
 * = k cd(ω t | m)` (Lawden, Elliptic Functions and Applications, Springer
 * 1989, section 5.2; DLMF 22.19.2 gives the same libration through `sn` at a
 * quarter-period shift, since `cd(u) = sn(K - u)`). Differentiating, with
 * `cos(θ / 2) = k' / dn` and `cd' = -k'^2 sd nd`, gives the rate `θ' = -2 k k'
 * ω sd(ω t | m)`, `k' = cos(θ0 / 2)`. The motion repeats every `4 K(m)` of
 * `ω t`, `K` the complete integral of the first kind, so the period is `4 K /
 * ω` (DLMF 22.19.2).
 *
 * The argument is reduced into one quarter period before the elliptic
 * functions are read: `ω t` modulo `4 K`, then `cd(u + 2 K) = -cd(u)`, `sd(u +
 * 2 K) = -sd(u)`, `cd(2 K - u) = -cd(u)` and `sd(2 K - u) = sd(u)` (DLMF
 * 22.4.3 and 22.6), so the error stays that of one quarter swing at any time:
 * nothing integrates and nothing accumulates (#4329, G13). Near a release at
 * 180 degrees the Cephes routine's own branch for `m` near 1 applies.
 */
export namespace motionProfilePendulum {
  /*
   * The small-swing angular frequency `ω = sqrt(m g A / I)`, radians per
   * second, multiplied in the archetype track's order so both agree to the
   * bit.
   */
  export function frequency(body: IAutoMovieMotionProfile.IBody): number {
    return Math.sqrt(
      (body.mass * AutoMovieEngineGravity.STANDARD * body.arm) / body.moment,
    );
  }

  /*
   * A pendulum made ready to sample: the frequency, the elliptic parameter and
   * its quarter period, computed once.
   */
  export interface IPrepared {
    /* The swing's amplitude from rest, radians, signed. */
    amplitude: number;

    /* `ω`, radians per second. */
    omega: number;

    /* `k = sin(θ0 / 2)`, signed with the release. */
    k: number;

    /* `k' = cos(θ0 / 2)`, positive. */
    complement: number;

    /* `m = k^2`. */
    parameter: number;

    /* `K(m)`. */
    quarter: number;
  }

  /*
   * Prepare a release, refusing figures that are not positive and a release
   * at or beyond the inverted balance.
   */
  export function prepare(profile: IAutoMovieMotionProfilePendulum): IPrepared {
    const body: IAutoMovieMotionProfile.IBody = profile.pendulum;
    for (const axis of ["mass", "moment", "arm"] as const)
      if (body[axis] <= 0)
        throw new Error(
          `AutoMovieEngineMotionProfile: pendulum.${axis} ${body[axis]} is not positive`,
        );
    const reach: number = Math.abs(profile.release - body.rest);
    if (reach >= 180)
      throw new Error(
        `AutoMovieEngineMotionProfile: a release ${reach} degrees from rest is not within the libration well below 180 degrees`,
      );
    const amplitude: number = ((profile.release - body.rest) * Math.PI) / 180;
    const k: number = Math.sin(amplitude / 2);
    const complement: number = Math.cos(amplitude / 2);
    return {
      amplitude,
      omega: frequency(body),
      k,
      complement,
      parameter: k * k,
      // `ellpk` takes the complementary parameter `1 - m = k'^2`, read directly from the cosine so a small swing loses nothing to `1 - k^2`.
      quarter: AutoMovieEngineEllipticFunctions.firstKind(
        complement * complement,
      ),
    };
  }

  /*
   * The swing `t` seconds after release: the turn from rest in radians, its
   * rate and acceleration.
   */
  export function prepareSample(
    prepared: IPrepared,
  ): (t: number) => IAutoMovieMotionProfile.IState {
    const { amplitude, omega, k, complement, parameter }: IPrepared = prepared;
    const K: number = prepared.quarter;
    const period: number = 4 * K;
    const half: number = 2 * K;
    const jacobiAt: (u: number) => AutoMovieEngineEllipticFunctions.IJacobi =
      AutoMovieEngineEllipticFunctions.prepareJacobi(parameter);
    const rate: number = -2 * k * complement * omega;
    const acceleration: number = -omega * omega;
    if (amplitude === 0)
      return (): IAutoMovieMotionProfile.IState => ({
        value: amplitude,
        rate: 0,
        acceleration: 0,
      });
    const releaseAcceleration: number = acceleration * Math.sin(amplitude);
    return (t: number): IAutoMovieMotionProfile.IState => {
      if (t === 0)
        return { value: amplitude, rate: 0, acceleration: releaseAcceleration };
      let u: number = omega * t;
      u -= period * Math.floor(u / period);
      // Half a period on, cd and sd change sign.
      let sign: number = 1;
      if (u >= half) {
        u -= half;
        sign = -1;
      }
      // Past a quarter, reflect about K: cd changes sign, sd keeps it.
      let cdSign: number = sign;
      if (u > K) {
        u = half - u;
        cdSign = -sign;
      }
      const jacobi: AutoMovieEngineEllipticFunctions.IJacobi = jacobiAt(u);
      const cd: number = (cdSign * jacobi.cn) / jacobi.dn;
      const sd: number = (sign * jacobi.sn) / jacobi.dn;
      const value: number = 2 * Math.asin(Math.max(-1, Math.min(1, k * cd)));
      return {
        value,
        rate: rate * sd,
        acceleration: acceleration * Math.sin(value),
      };
    };
  }
}
