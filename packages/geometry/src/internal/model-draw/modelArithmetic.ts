import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type { IModelMeasure } from "./IModelMeasure";
import { combineModelUnits } from "./combineModelUnits";
import { modelFunction } from "./modelFunction";
import { raiseModelUnit } from "./raiseModelUnit";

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
        value = node.operator === "min" ? Math.min(a.value, b.value)
          : node.operator === "max" ? Math.max(a.value, b.value)
          : node.operator === "+" ? a.value + b.value : a.value - b.value;
        break;
      case "*":
        unit = a.unit === undefined ? carried(b)
          : b.unit === undefined ? carried(a) : combineModelUnits(a.unit, b.unit, "*");
        value = a.value * b.value;
        break;
      case "/":
        if (!b.value) throw new RangeError("A dimension divisor is zero");
        unit = b.unit === undefined || (a.unit === undefined && b.unit === "") ? carried(a)
          : combineModelUnits(a.unit ?? "", b.unit, "/");
        value = a.value / b.value;
        break;
      case "^":
        if (b.unit)
          throw new RangeError(`An exponent is a plain number, not ${b.unit}`);
        if (a.value < 0 && !Number.isInteger(b.value))
          throw new RangeError(`${a.value} has no power of ${b.value}`);
        unit = a.unit === undefined ? undefined : raiseModelUnit(a.unit, b.value);
        value = powBinary64(a.value, b.value);
        break;
    }
    // Own arithmetic operation can overflow binary64.
    if (Math.abs(value) === Infinity)
      throw new RangeError("Dimension arithmetic overflowed");
    return unit === undefined ? { value } : { value, unit };
  }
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
