import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type { IModelMeasure } from "./IModelMeasure";
import { combineModelUnits } from "./combineModelUnits";
import { modelFunction } from "./modelFunction";
import { operandError } from "./operandError";
import { orderedMeasure } from "./orderedMeasure";
import { raiseModelUnit } from "./raiseModelUnit";

const HALF_EPS: number = Number.EPSILON / 2;
const OUTWARD: number = 1 + 4 * Number.EPSILON;

export function modelArithmetic(
  input: Operand,
  read: (
    quantity: Quantity,
    path: readonly (string | number)[],
  ) => IModelMeasure,
  path: readonly (string | number)[] = [],
  measures?: Map<object, IModelMeasure>,
  expectedUnit?: string,
): IModelMeasure {
  const needsPath: boolean = read.length >= 2;
  const stack: (string | number)[] | null = needsPath ? [...path] : null;
  const result = evalNode(input);
  // Cache the ordinary quotient. Only the receiving field decides whether
  // its literal is a scalar or a measurement in the other operand's unit.
  return expectedUnit === "" ? ratio(input, result) : result;

  function evalNode(node: Operand): IModelMeasure {
    if (typeof node === "number") return { value: node };
    // Readers that report each path must visit even a repeated quantity.
    if (!measures || stack) return compute(node);
    const known = measures.get(node);
    if (known) return known;
    const result = compute(node);
    measures.set(node, result);
    return result;
  }

  function compute(node: Exclude<Operand, number>): IModelMeasure {
    if ("dimension" in node) return read(node, stack ? stack.slice() : EMPTY_PATH);
    if ("function" in node) {
      if (node.function === "ordered") {
        const at = (value: Operand, ...suffix: (string | number)[]): IModelMeasure => {
          if (!stack) return evalNode(value);
          stack.push(...suffix);
          try {
            return evalNode(value);
          } finally {
            stack.length -= suffix.length;
          }
        };
        const by: IModelMeasure[] = node.by.map((key, i) => at(key, "by", i));
        const values: IModelMeasure[] = node.values === node.by && !stack
          ? by
          : node.values.map((value, i) => at(value, "values", i));
        return orderedMeasure(by, values, ratio(node.index, at(node.index, "index")));
      }
      let operand: IModelMeasure;
      if (stack) {
        stack.push("of");
        try {
          operand = evalNode(node.of);
        } finally {
          stack.pop();
        }
      } else operand = evalNode(node.of);
      switch (node.function) {
        case "floor":
        case "exp":
        case "ln":
        case "atan":
        case "asin":
        case "acos":
          operand = ratio(node.of, operand);
          break;
        case "sqrt":
        case "cbrt":
        case "sin":
        case "cos":
        case "tan":
          break;
      }
      const result: IModelMeasure = modelFunction(node.function, operand);
      if (Math.abs(result.value) === Infinity)
        throw new RangeError("Dimension arithmetic overflowed");
      return result;
    }
    let a: IModelMeasure;
    let b: IModelMeasure;
    const leftNode: Operand = node.left;
    const rightNode: Operand = node.right;
    const operator = node.operator;
    if (stack) {
      stack.push("left");
      try {
        a = evalNode(leftNode);
      } finally {
        stack.pop();
      }
      stack.push("right");
      try {
        b = evalNode(rightNode);
      } finally {
        stack.pop();
      }
    } else {
      a = evalNode(leftNode);
      b = evalNode(rightNode);
    }
    let unit: string | undefined;
    let value: number = 0;
    let error: number = 0;
    const ea: number = operandError(a);
    const eb: number = operandError(b);
    if (operator === ">" || operator === "+" || operator === "-" ||
        operator === "min" || operator === "max") {
      if (a.unit === "") b = ratio(rightNode, b);
      else if (b.unit === "") a = ratio(leftNode, a);
    }
    switch (operator) {
      case ">":
        if (a.unit !== undefined && b.unit !== undefined && a.unit !== b.unit)
          throw new RangeError(`Cannot compare dimensions in ${a.unit} and ${b.unit}`);
        return { value: a.value > b.value ? 1 : 0, unit: "" };
      case "+":
      case "min":
      case "max":
      case "-":
        if (a.unit !== undefined && b.unit !== undefined && a.unit !== b.unit)
          throw new RangeError(`Cannot add dimensions in ${a.unit} and ${b.unit}`);
        unit = a.unit ?? b.unit;
        if (operator === "min" || operator === "max") {
          value = operator === "min" ? Math.min(a.value, b.value) : Math.max(a.value, b.value);
          error = Math.max(a.error ?? 0, b.error ?? 0);
        } else {
          value = operator === "+" ? a.value + b.value : a.value - b.value;
          error = (ea + eb + HALF_EPS * Math.abs(value)) * OUTWARD;
        }
        break;
      case "*":
        unit = a.unit === undefined ? carried(b)
          : b.unit === undefined ? carried(a) : combineModelUnits(a.unit, b.unit, "*");
        value = a.value * b.value;
        error = (Math.abs(a.value) * eb + Math.abs(b.value) * ea + ea * eb + HALF_EPS * Math.abs(value)) * OUTWARD;
        break;
      case "/": {
        if (!b.value) throw new RangeError("A dimension divisor is zero");
        unit = b.unit === undefined || (a.unit === undefined && b.unit === "") ? carried(a)
          : combineModelUnits(a.unit ?? "", b.unit, "/");
        value = a.value / b.value;
        const denom: number = Math.abs(b.value) - eb;
        error = denom > 0
          ? ((ea + Math.abs(value) * eb) / denom + HALF_EPS * Math.abs(value)) * OUTWARD
          : Infinity;
        break;
      }
      case "^": {
        b = ratio(rightNode, b);
        if (b.unit)
          throw new RangeError(`An exponent is a plain number, not ${b.unit}`);
        let base: number = a.value;
        if (base < 0 && !Number.isInteger(b.value)) {
          const derivedErr: number = a.error ?? 0;
          if (derivedErr > 0 && derivedErr < Infinity && base + derivedErr >= 0) {
            base = 0;
          } else {
            throw new RangeError(`${a.value} has no power of ${b.value}`);
          }
        }
        unit = a.unit === undefined ? undefined : raiseModelUnit(a.unit, b.value);
        value = powBinary64(base, b.value);
        if (ea === 0 && eb === 0) {
          error = Number.isSafeInteger(value) ? 0 : 2 * Number.EPSILON * Math.abs(value);
        } else {
          // For a positive base log(x^y) is bilinear in log(x) and y.
          // The four corners bound the result even for large exponents.
          // A fixed integer power may also have an extremum at zero.
          // On a negative base only integral exponents are in the real
          // domain. An interval narrower than one on either side of an
          // integer cannot introduce a second integral exponent.
          const fixed: boolean = Number.isInteger(b.value) && (eb === 0 || (base < 0 && eb < 1));
          if (base < 0 && !fixed)
            throw new RangeError("Cannot bound a negative base with varying exponent");
          const lo: number = ea ? outward(base - ea, false) : base;
          const hi: number = ea ? outward(base + ea, true) : base;
          const least: number = !fixed && eb ? outward(b.value - eb, false) : b.value;
          const most: number = !fixed && eb ? outward(b.value + eb, true) : b.value;
          if (lo <= 0 && hi >= 0 && least < 0)
            throw new RangeError("A dimension power may divide by zero");
          const lower: number = fixed ? lo : Math.max(0, lo);
          let prop: number = lower <= 0 && hi >= 0 && least > 0 ? Math.abs(value) : 0;
          for (const x of lower === hi ? [lower] : [lower, hi]) {
            const first: number = powBinary64(x, least);
            prop = Math.max(prop, Math.abs(first - value));
            if (least !== most)
              prop = Math.max(prop, Math.abs(powBinary64(x, most) - value));
          }
          error = (prop + 4 * Number.EPSILON * (Math.abs(value) + prop)) * OUTWARD;
        }
        break;
      }
    }
    // Own arithmetic operation can overflow binary64.
    if (Math.abs(value) === Infinity)
      throw new RangeError("Dimension arithmetic overflowed");
    if (!(error >= 0 && error < Infinity))
      throw new RangeError("Cannot bound the rounding of the dimension arithmetic");
    const boundedError: number | undefined = error > 0 ? error : undefined;
    return unit === undefined
      ? (boundedError !== undefined ? { value, error: boundedError } : { value })
      : (boundedError !== undefined ? { value, unit, error: boundedError } : { value, unit });
  }
}

function outward(value: number, upper: boolean): number {
  if (Math.abs(value) >= Number.MAX_VALUE)
    throw new RangeError("Dimension power interval overflowed");
  return adjacentFloat64(value, upper);
}

const EMPTY_PATH: readonly (string | number)[] = [];
type Operand = IAutoMovieCompilerQueryContext.IData<
  IAutoMovieModelDeclaration.IExpression<string>
>;

type Quantity = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IQuantity>;

/** In a ratio, a literal names the same unit as the measured operand. */
function ratio(node: Operand, measure: IModelMeasure): IModelMeasure {
  if (measure.unit && typeof node !== "number" && "operator" in node &&
      node.operator === "/" && (typeof node.left === "number" || typeof node.right === "number"))
    return { ...measure, unit: "" };
  return measure;
}

/**
 * Unit of a measure times a literal. A literal beside a plain ratio may be a
 * rate, such as 180 degrees for each half turn, so the unit stays open.
 */
function carried({ unit }: IModelMeasure): string | undefined {
  return unit === "" ? undefined : unit;
}
