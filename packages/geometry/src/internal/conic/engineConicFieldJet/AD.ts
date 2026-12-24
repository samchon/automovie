
import { cbrtJet } from "./cbrtJet";
import { divideJet } from "./divideJet";
import { expJet } from "./expJet";
import { logJet } from "./logJet";
import { multiplyJet } from "./multiplyJet";
import { sqrtJet } from "./sqrtJet";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";

/** Source-partial algebra; each result is a fresh jet. */
export const AD: IAutoMovieConicFieldJet.IAlgebra<IAutoMovieConicFieldJet.IJet> =
  {
    /** Primal value without changing derivative data. */
    value: (input: IAutoMovieConicFieldJet.IJet): number => input[0],

    /** A declared constant in both source coordinates. */
    constant: (value: number): IAutoMovieConicFieldJet.IJet => [
      value,
      0,
      0,
      0,
      0,
      0,
    ],

    /** Componentwise sum. */
    add: (
      a: IAutoMovieConicFieldJet.IJet,
      b: IAutoMovieConicFieldJet.IJet,
    ): IAutoMovieConicFieldJet.IJet => [
      a[0] + b[0],
      a[1] + b[1],
      a[2] + b[2],
      a[3] + b[3],
      a[4] + b[4],
      a[5] + b[5],
    ],

    /** Componentwise difference. */
    subtract: (
      a: IAutoMovieConicFieldJet.IJet,
      b: IAutoMovieConicFieldJet.IJet,
    ): IAutoMovieConicFieldJet.IJet => [
      a[0] - b[0],
      a[1] - b[1],
      a[2] - b[2],
      a[3] - b[3],
      a[4] - b[4],
      a[5] - b[5],
    ],

    /** Full product rule. */
    multiply: multiplyJet,

    /** Quotient recurrence using already computed first partials. */
    divide: divideJet,

    /** Differentiate y squared equals input. */
    sqrt: sqrtJet,

    /** Differentiate y cubed equals input. */
    cbrt: cbrtJet,

    /** Logarithmic first and second partials. */
    log: logJet,

    /** Exponential partials with reused scaled first derivatives. */
    exp: expJet,
  };
