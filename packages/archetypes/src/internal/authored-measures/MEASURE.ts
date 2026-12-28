import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "./difference";
import { quotient } from "./quotient";
import { scaled } from "./scaled";
import { sum } from "./sum";

/**
 * Relations between authored measures, each a plain number or an expression over a draw.
 *
 * What two plain numbers make stays a plain number, so that a declaration of stated sizes
 * reads as sizes. Angles are degrees.
 */
export const MEASURE = {
  plus: (...terms: readonly Measure[]): Measure =>
    terms.reduce((left: Measure, right: Measure): Measure => {
      if (typeof left === "number" && typeof right === "number")
        return left + right;
      if (left === 0) return right;
      if (right === 0) return left;
      return sum(left, right);
    }, 0),

  less: (left: Measure, right: Measure): Measure => {
    if (typeof left === "number" && typeof right === "number")
      return left - right;
    if (right === 0) return left;
    return left === 0 ? scaled(-1, right) : difference(left, right);
  },

  times: (left: Measure, right: Measure): Measure => {
    if (typeof left === "number" && typeof right === "number")
      return left * right;
    if (left === 0 || right === 0) return 0;
    if (left === 1) return right;
    if (right === 1) return left;
    return { operator: "*", left, right };
  },

  /** The share that one measure is of another of the same unit. */
  over: (left: Measure, right: Measure): Measure =>
    typeof left === "number" && typeof right === "number"
      ? left / right
      : quotient(left, right),

  least: (left: Measure, right: Measure): Measure =>
    typeof left === "number" && typeof right === "number"
      ? Math.min(left, right)
      : { operator: "min", left, right },

  most: (left: Measure, right: Measure): Measure =>
    typeof left === "number" && typeof right === "number"
      ? Math.max(left, right)
      : { operator: "max", left, right },

  root: (value: Measure): Measure =>
    typeof value === "number" ? Math.sqrt(value) : { function: "sqrt", of: value },

  sine: (angle: Measure): Measure =>
    angle === 0 ? 0 : { function: "sin", of: angle },

  cosine: (angle: Measure): Measure =>
    angle === 0 ? 1 : { function: "cos", of: angle },

  /** The angle whose tangent a share is, from -90 to 90. */
  arctangent: (share: Measure): Measure =>
    share === 0 ? 0 : { function: "atan", of: share },

  /** The angle whose sine a share is, from -90 to 90. */
  arcsine: (share: Measure): Measure =>
    share === 0 ? 0 : { function: "asin", of: share },
} as const;

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
