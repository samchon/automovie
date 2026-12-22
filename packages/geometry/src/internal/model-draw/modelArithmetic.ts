import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IModelMeasure } from "./IModelMeasure";

type Operand = IAutoMovieCompilerQueryContext.IData<
  IAutoMovieModelDeclaration.IArithmetic<string>["left"]
>;
type Quantity = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IQuantity>;

export function modelArithmetic(
  input: Operand,
  read: (quantity: Quantity, path: readonly (string | number)[]) => IModelMeasure,
  path: readonly (string | number)[] = [],
): IModelMeasure {
  if (typeof input === "number" || "dimension" in input) {
    return typeof input === "number" ? { value: input } : read(input, path);
  }
  const a: IModelMeasure = modelArithmetic(input.left, read, [...path, "left"]);
  const b: IModelMeasure = modelArithmetic(input.right, read, [...path, "right"]);
  let unit: AutoMovieModelUnit | undefined;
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
      if (a.unit === "m" && b.unit === "m") unit = "m2";
      else if (a.unit && b.unit) {
        const pair: string = [a.unit, b.unit].sort(compareCodeUnits).join("*");
        if (pair === "kg/m*m" || pair === "kg/m2*m2" || pair === "kg/m3*m3") unit = "kg";
        else if (pair === "kg/m2*m" || pair === "kg/m3*m2") unit = "kg/m";
        else if (pair === "kg/m3*m") unit = "kg/m2";
        else if (pair === "m*m2") unit = "m3";
        else if (pair === "N*m") unit = "J";
        else throw new RangeError(`Unsupported product ${pair}`);
      } else unit = a.unit || b.unit || (a.unit ?? b.unit);
      value = a.value * b.value;
      break;
    case "/":
      if (!b.value) throw new RangeError("A dimension divisor is zero");
      if (!b.unit) unit = a.unit;
      else if (a.unit === b.unit) unit = "";
      else if (a.unit === "m2" && b.unit === "m") unit = "m";
      else if (a.unit === "m3" && b.unit === "m") unit = "m2";
      else if (a.unit === "m3" && b.unit === "m2") unit = "m";
      else if (a.unit === "kg" && b.unit === "m2") unit = "kg/m2";
      else if (a.unit === "kg" && b.unit === "m3") unit = "kg/m3";
      else if (a.unit === "kg" && b.unit === "kg/m3") unit = "m3";
      else if (a.unit === "kg" && b.unit === "m") unit = "kg/m";
      else if (a.unit === "kg/m" && b.unit === "m") unit = "kg/m2";
      else if (a.unit === "J" && b.unit === "N") unit = "m";
      else if (a.unit === "J" && b.unit === "m") unit = "N";
      else throw new RangeError(`Unsupported quotient by ${b.unit}`);
      value = a.value / b.value;
      break;
  }
  // Own arithmetic operation can overflow binary64.
  if (Math.abs(value) === Infinity) throw new RangeError("Dimension arithmetic overflowed");
  return unit === undefined ? { value } : { value, unit };
}
