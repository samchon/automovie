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
import { evaluateLawExpression } from "./evaluateLawExpression";

const DEG_TO_RAD: number = Math.PI / 180;
const RAD_TO_DEG: number = 180 / Math.PI;

type CompiledNode =
  | { readonly constant: true; readonly value: number }
  | { readonly constant: false; readonly evaluate: (value: number) => number };

/**
 * Compile and constant-fold a one-parameter curve law expression once so
 * repeated sampling avoids AST traversal and constant subexpression recomputation.
 */
export function prepareLawExpression(
  expr: IAutoMovieModelDeclaration.IExpression<string>,
  parameter: string,
  angleUnit: "rad" | "deg" = "rad",
): (value: number) => number {
  const compiled: CompiledNode = compileNode(expr, parameter, angleUnit);
  if (compiled.constant) {
    const constantValue: number = compiled.value;
    return (): number => constantValue;
  }
  return compiled.evaluate;
}

function compileNode(
  expr: IAutoMovieModelDeclaration.IExpression<string>,
  parameter: string,
  angleUnit: "rad" | "deg",
): CompiledNode {
  if (typeof expr === "number") return { constant: true, value: expr };
  if ("dimension" in expr) {
    return expr.dimension === parameter
      ? { constant: false, evaluate: (value: number): number => value }
      : { constant: true, value: Number.NaN };
  }
  if ("operator" in expr) {
    const left: CompiledNode = compileNode(expr.left, parameter, angleUnit);
    const right: CompiledNode = compileNode(expr.right, parameter, angleUnit);
    if (left.constant) {
      if (right.constant)
        return {
          constant: true,
          value: applyBinary(expr.operator, left.value, right.value),
        };
      return {
        constant: false,
        evaluate: bindLeft(expr.operator, left.value, right.evaluate),
      };
    }
    if (right.constant) {
      const le = left.evaluate;
      const rv: number = right.value;
      return { constant: false, evaluate: bindRight(expr.operator, le, rv) };
    }
    const le = left.evaluate;
    const re = right.evaluate;
    return { constant: false, evaluate: bindBoth(expr.operator, le, re) };
  }
  // Smooth laws exclude rank selection. Keep the sampled fallback alongside the finding.
  if (expr.function === "ordered")
    return { constant: false, evaluate: (value) => evaluateLawExpression(expr, parameter, value, angleUnit) };
  const arg: CompiledNode = compileNode(expr.of, parameter, angleUnit);
  if (arg.constant) {
    return {
      constant: true,
      value: applyUnary(expr.function, arg.value, angleUnit),
    };
  }
  return {
    constant: false,
    evaluate: bindUnary(expr.function, arg.evaluate, angleUnit),
  };
}

type BinaryOp = Extract<
  IAutoMovieModelDeclaration.IExpression<string>,
  { readonly operator: string }
>["operator"];

type UnaryFn = IAutoMovieModelDeclaration.IFunction<string>["function"];

function applyBinary(op: BinaryOp, left: number, right: number): number {
  switch (op) {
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

function bindLeft(
  op: BinaryOp,
  left: number,
  right: (v: number) => number,
): (v: number) => number {
  switch (op) {
    case "+":
      return (v) => left + right(v);
    case "-":
      return (v) => left - right(v);
    case "*":
      return (v) => left * right(v);
    case "/":
      return (v) => {
        const r: number = right(v);
        return r === 0 ? Number.NaN : left / r;
      };
    case "^":
      return (v) => powBinary64(left, right(v));
    case "min":
      return (v) => {
        const r: number = right(v);
        return left <= r ? left : r;
      };
    case "max":
      return (v) => {
        const r: number = right(v);
        return left >= r ? left : r;
      };
    case ">":
      return (v) => (left > right(v) ? 1 : 0);
  }
}

function bindRight(
  op: BinaryOp,
  left: (v: number) => number,
  right: number,
): (v: number) => number {
  switch (op) {
    case "+":
      return (v) => left(v) + right;
    case "-":
      return (v) => left(v) - right;
    case "*":
      return (v) => left(v) * right;
    case "/":
      return right === 0 ? () => Number.NaN : (v) => left(v) / right;
    case "^":
      return (v) => powBinary64(left(v), right);
    case "min":
      return (v) => {
        const l: number = left(v);
        return l <= right ? l : right;
      };
    case "max":
      return (v) => {
        const l: number = left(v);
        return l >= right ? l : right;
      };
    case ">":
      return (v) => (left(v) > right ? 1 : 0);
  }
}

function bindBoth(
  op: BinaryOp,
  left: (v: number) => number,
  right: (v: number) => number,
): (v: number) => number {
  switch (op) {
    case "+":
      return (v) => left(v) + right(v);
    case "-":
      return (v) => left(v) - right(v);
    case "*":
      return (v) => left(v) * right(v);
    case "/":
      return (v) => {
        const l: number = left(v);
        const r: number = right(v);
        return r === 0 ? Number.NaN : l / r;
      };
    case "^":
      return (v) => powBinary64(left(v), right(v));
    case "min":
      return (v) => {
        const l: number = left(v);
        const r: number = right(v);
        return l <= r ? l : r;
      };
    case "max":
      return (v) => {
        const l: number = left(v);
        const r: number = right(v);
        return l >= r ? l : r;
      };
    case ">":
      return (v) => (left(v) > right(v) ? 1 : 0);
  }
}

function applyUnary(
  fn: UnaryFn,
  arg: number,
  angleUnit: "rad" | "deg",
): number {
  switch (fn) {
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

function bindUnary(
  fn: UnaryFn,
  arg: (v: number) => number,
  angleUnit: "rad" | "deg",
): (v: number) => number {
  switch (fn) {
    case "sqrt":
      return (v) => {
        const a: number = arg(v);
        return a < 0 ? Number.NaN : Math.sqrt(a);
      };
    case "cbrt":
      return (v) => cbrtBinary64(arg(v));
    case "exp":
      return (v) => expBinary64(arg(v));
    case "ln":
      return (v) => {
        const a: number = arg(v);
        return a <= 0 ? Number.NaN : logBinary64(a);
      };
    case "floor":
      return (v) => Math.floor(arg(v));
    case "sin":
      return angleUnit === "deg"
        ? (v) => sinBinary64(arg(v) * DEG_TO_RAD)
        : (v) => sinBinary64(arg(v));
    case "cos":
      return angleUnit === "deg"
        ? (v) => cosBinary64(arg(v) * DEG_TO_RAD)
        : (v) => cosBinary64(arg(v));
    case "tan":
      return angleUnit === "deg"
        ? (v) => tanBinary64(arg(v) * DEG_TO_RAD)
        : (v) => tanBinary64(arg(v));
    case "asin":
      return angleUnit === "deg"
        ? (v) => asinBinary64(arg(v)) * RAD_TO_DEG
        : (v) => asinBinary64(arg(v));
    case "acos":
      return angleUnit === "deg"
        ? (v) => acosBinary64(arg(v)) * RAD_TO_DEG
        : (v) => acosBinary64(arg(v));
    case "atan":
      return angleUnit === "deg"
        ? (v) => atanBinary64(arg(v)) * RAD_TO_DEG
        : (v) => atanBinary64(arg(v));
  }
}
