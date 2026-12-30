import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { logBinary64 } from "../binary64/binary64Operations/logBinary64";
import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type { IModelMeasure } from "./IModelMeasure";
import { combineModelUnits } from "./combineModelUnits";
import { modelFunction } from "./modelFunction";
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
): IModelMeasure {
  const needsPath: boolean = read.length >= 2;
  const stack: (string | number)[] | null = needsPath ? [...path] : null;
  return evalNode(input);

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
        return orderedMeasure(by, values, at(node.index, "index"));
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
      const result: IModelMeasure = modelFunction(node.function, operand);
      if (Math.abs(result.value) === Infinity)
        throw new RangeError("Dimension arithmetic overflowed");
      return result;
    }
    let a: IModelMeasure;
    let b: IModelMeasure;
    if (stack) {
      stack.push("left");
      try {
        a = evalNode(node.left);
      } finally {
        stack.pop();
      }
      stack.push("right");
      try {
        b = evalNode(node.right);
      } finally {
        stack.pop();
      }
    } else {
      a = evalNode(node.left);
      b = evalNode(node.right);
    }
    let unit: string | undefined;
    let value: number;
    let error: number = 0;
    const ea: number = operandError(a);
    const eb: number = operandError(b);
    switch (node.operator) {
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
        if (node.operator === "min" || node.operator === "max") {
          value = node.operator === "min" ? Math.min(a.value, b.value) : Math.max(a.value, b.value);
          error = Math.max(a.error ?? 0, b.error ?? 0);
        } else {
          value = node.operator === "+" ? a.value + b.value : a.value - b.value;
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
          let prop: number = 0;
          if (base !== 0 && ea > 0) {
            prop += Math.abs((b.value * value) / base) * ea;
          } else if (base === 0 && b.value > 0 && ea > 0) {
            prop += powBinary64(ea, b.value);
          }
          if (base > 0 && eb > 0) {
            prop += Math.abs(value * logBinary64(base)) * eb;
          }
          error = (prop + 2 * Number.EPSILON * Math.abs(value)) * OUTWARD;
        }
        break;
      }
    }
    // Own arithmetic operation can overflow binary64.
    if (Math.abs(value) === Infinity)
      throw new RangeError("Dimension arithmetic overflowed");
    const boundedError: number | undefined = error > 0 && error < Infinity ? error : undefined;
    return unit === undefined
      ? (boundedError !== undefined ? { value, error: boundedError } : { value })
      : (boundedError !== undefined ? { value, unit, error: boundedError } : { value, unit });
  }
}

/** Rounding error of an operand entering an arithmetic operation. */
function operandError(m: IModelMeasure): number {
  if (m.error !== undefined && m.error > 0) return m.error;
  return Number.isSafeInteger(m.value) ? 0 : HALF_EPS * Math.abs(m.value);
}

const EMPTY_PATH: readonly (string | number)[] = [];
type Operand = IAutoMovieCompilerQueryContext.IData<
  IAutoMovieModelDeclaration.IExpression<string>
>;

type Quantity = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IQuantity>;

/**
 * Unit of a measure times a literal. A literal beside a plain ratio may be a
 * rate, such as 180 degrees for each half turn, so the unit stays open.
 */
function carried({ unit }: IModelMeasure): string | undefined {
  return unit === "" ? undefined : unit;
}
