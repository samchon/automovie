import type { IAutoMovieMotionProfile } from "@automovie/interface";

import { AutoMovieCoreEllipticFunctions } from "../../../math/calculus/AutoMovieCoreEllipticFunctions";
import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic/positiveModulo";
import type { IPreparedMotionPendulum } from "./IPreparedMotionPendulum";

/**
 * The swing `t` seconds after release: the turn from rest in radians, its
 * rate and acceleration.
 */
export function prepareMotionPendulumSample(
  prepared: IPreparedMotionPendulum,
): (t: number) => IAutoMovieMotionProfile.IState {
  const { amplitude, omega, k, complement, parameter }: IPreparedMotionPendulum = prepared;
  const K: number = prepared.quarter;
  const period: number = 4 * K;
  const half: number = 2 * K;
  const jacobiAt: (u: number) => AutoMovieCoreEllipticFunctions.IJacobi =
    AutoMovieCoreEllipticFunctions.prepareJacobi(parameter);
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
    let u: number = positiveModulo(omega * t, period);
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
    const jacobi: AutoMovieCoreEllipticFunctions.IJacobi = jacobiAt(u);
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
