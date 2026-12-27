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
): IModelMeasure {
  if (typeof input === "number" || "dimension" in input) {
    return typeof input === "number" ? { value: input } : read(input, path);
  }
  if ("function" in input) {
    const result: IModelMeasure = modelFunction(
      input.function,
      modelArithmetic(input.of, read, [...path, "of"]),
    );
    if (Math.abs(result.value) === Infinity)
      throw new RangeError("Dimension arithmetic overflowed");
    return result;
  }
  const a: IModelMeasure = modelArithmetic(input.left, read, [...path, "left"]);
  const b: IModelMeasure = modelArithmetic(input.right, read, [
    ...path,
    "right",
  ]);
  let unit: string | undefined;
  let value: number;
  switch (input.operator) {
    case "+":
    case "min":
    case "max":
    case "-":
      if (a.unit !== undefined && b.unit !== undefined && a.unit !== b.unit)
        throw new RangeError(`Cannot add dimensions in ${a.unit} and ${b.unit}`);
      unit = a.unit ?? b.unit;
      value = input.operator === "min" ? Math.min(a.value, b.value)
        : input.operator === "max" ? Math.max(a.value, b.value)
        : input.operator === "+" ? a.value + b.value : a.value - b.value;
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
