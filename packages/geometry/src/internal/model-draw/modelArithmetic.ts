import type { AutoMovieModelUnit, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IModelMeasure } from "./IModelMeasure";

export function modelArithmetic(
  input: IAutoMovieModelDeclaration.IArithmetic<string>["left"],
  read: (quantity: IAutoMovieModelDeclaration.IQuantity) => IModelMeasure,
): IModelMeasure {
  if (typeof input === "number") return { value: input };
  if ("dimension" in input) return read(input);
  const a: IModelMeasure = modelArithmetic(input.left, read);
  const b: IModelMeasure = modelArithmetic(input.right, read);
  let unit: AutoMovieModelUnit | undefined;
  let value: number;
  switch (input.operator) {
    case "+":
    case "-":
      if (a.unit !== undefined && b.unit !== undefined && a.unit !== b.unit)
        throw new RangeError(`Cannot add dimensions in ${a.unit} and ${b.unit}`);
      unit = a.unit ?? b.unit;
      value = input.operator === "+" ? a.value + b.value : a.value - b.value;
      break;
    case "*":
      if (a.unit && b.unit) {
        const pair: string = [a.unit, b.unit].sort().join("*");
        if (pair === "kg/m*m") unit = "kg";
        else if (pair === "kg/m2*m") unit = "kg/m";
        else if (pair === "N*m") unit = "J";
        else throw new RangeError(`Unsupported product ${pair}`);
      } else unit = a.unit || b.unit || (a.unit ?? b.unit);
      value = a.value * b.value;
      break;
    case "/":
      if (!b.value) throw new RangeError("A dimension divisor is zero");
      if (!b.unit) unit = a.unit;
      else if (a.unit === b.unit) unit = "";
      else if (a.unit === "kg" && b.unit === "m") unit = "kg/m";
      else if (a.unit === "kg/m" && b.unit === "m") unit = "kg/m2";
      else if (a.unit === "J" && b.unit === "N") unit = "m";
      else if (a.unit === "J" && b.unit === "m") unit = "N";
      else throw new RangeError(`Unsupported quotient by ${b.unit}`);
      value = a.value / b.value;
      break;
  }
  if (!Number.isFinite(value)) throw new RangeError("Dimension arithmetic overflowed");
  return unit === undefined ? { value } : { value, unit };
}
