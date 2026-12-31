import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { atanBinary64 } from "../binary64/binary64Operations/atanBinary64";
import { cbrtBinary64 } from "../binary64/binary64Operations/cbrtBinary64";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { expBinary64 } from "../binary64/binary64Operations/expBinary64";
import { logBinary64 } from "../binary64/binary64Operations/logBinary64";
import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { tanBinary64 } from "../binary64/binary64Operations/tanBinary64";
import { orderedIndex } from "../model-draw/orderedIndex";

const DEG_TO_RAD: number = Math.PI / 180;
const RAD_TO_DEG: number = 180 / Math.PI;

/**
 * Evaluate a one-parameter curve law expression at `value` using deterministic
 * binary64 elementary operations.
 */
export function evaluateLawExpression(
  expr: IAutoMovieModelDeclaration.IExpression<string>,
  parameter: string,
  value: number,
  angleUnit: "rad" | "deg" = "rad",
): number {
  if (typeof expr === "number") return expr;
  if ("dimension" in expr) {
    return expr.dimension === parameter ? value : Number.NaN;
  }
  if ("operator" in expr) {
    const left: number = evaluateLawExpression(expr.left, parameter, value, angleUnit);
    const right: number = evaluateLawExpression(expr.right, parameter, value, angleUnit);
    switch (expr.operator) {
      case "+":
        return left + right;
      case "-":
        return left - right;
      case "*":
        return left * right;
      case "/":
        return right === 0 ? Number.NaN : left / right;
      case "^":
        return powBinary64(left, right);
      case "min":
        return left <= right ? left : right;
      case "max":
        return left >= right ? left : right;
      case ">":
        return left > right ? 1 : 0;
    }
  }
  if (expr.function === "ordered") {
    const read = (term: IAutoMovieModelDeclaration.IExpression<string>): number =>
      evaluateLawExpression(term, parameter, value, angleUnit);
    const keys: number[] = expr.by.map(read);
    const values: number[] = expr.values.map(read);
    const at: number | undefined = orderedIndex(keys, read(expr.index));
    return at === undefined || keys.length !== values.length ? Number.NaN : values[at]!;
  }
  const arg: number = evaluateLawExpression(expr.of, parameter, value, angleUnit);
  switch (expr.function) {
    case "sqrt":
      return arg < 0 ? Number.NaN : Math.sqrt(arg);
    case "cbrt":
      return cbrtBinary64(arg);
    case "exp":
      return expBinary64(arg);
    case "ln":
      return arg <= 0 ? Number.NaN : logBinary64(arg);
    case "floor":
      return Math.floor(arg);
    case "sin":
      return sinBinary64(angleUnit === "deg" ? arg * DEG_TO_RAD : arg);
    case "cos":
      return cosBinary64(angleUnit === "deg" ? arg * DEG_TO_RAD : arg);
    case "tan":
      return tanBinary64(angleUnit === "deg" ? arg * DEG_TO_RAD : arg);
    case "asin": {
      const rad: number = asinBinary64(arg);
      return angleUnit === "deg" ? rad * RAD_TO_DEG : rad;
    }
    case "acos": {
      const rad: number = acosBinary64(arg);
      return angleUnit === "deg" ? rad * RAD_TO_DEG : rad;
    }
    case "atan": {
      const rad: number = atanBinary64(arg);
      return angleUnit === "deg" ? rad * RAD_TO_DEG : rad;
    }
  }
}
