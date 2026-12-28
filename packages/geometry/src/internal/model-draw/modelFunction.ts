import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { atanBinary64 } from "../binary64/binary64Operations/atanBinary64";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { expBinary64 } from "../binary64/binary64Operations/expBinary64";
import { logBinary64 } from "../binary64/binary64Operations/logBinary64";
import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { tanBinary64 } from "../binary64/binary64Operations/tanBinary64";
import type { IModelMeasure } from "./IModelMeasure";
import { raiseModelUnit } from "./raiseModelUnit";

/** A function of one measure, with the unit of its result. */
export function modelFunction(
  name: IAutoMovieModelDeclaration.IFunction<string>["function"],
  { value, unit }: IModelMeasure,
): IModelMeasure {
  switch (name) {
    case "floor":
      return plain(Math.floor(value));
    case "sqrt":
      within(value >= 0);
      return root(Math.sqrt(value), 1 / 2);
    case "cbrt":
      return root(
        value === 0
          ? value
          : (value < 0 ? -1 : 1) * powBinary64(Math.abs(value), 1 / 3),
        1 / 3,
      );
    case "exp":
      return plain(expBinary64(value));
    case "ln":
      within(value > 0);
      return plain(logBinary64(value));
    case "sin":
      return turned(sinBinary64);
    case "cos":
      return turned(cosBinary64);
    case "tan":
      return turned(tanBinary64);
    case "asin":
      within(Math.abs(value) <= 1);
      return angle(asinBinary64(value));
    case "acos":
      within(Math.abs(value) <= 1);
      return angle(acosBinary64(value));
    case "atan":
      return angle(atanBinary64(value));
  }

  function within(held: boolean): void {
    if (!held) throw new RangeError(`${value} has no ${name}`);
  }

  function root(result: number, power: number): IModelMeasure {
    return unit === undefined
      ? { value: result }
      : { value: result, unit: raiseModelUnit(unit, power) };
  }

  function plain(result: number): IModelMeasure {
    if (unit) throw new RangeError(`${name} reads a plain number, not ${unit}`);
    return { value: result, unit: "" };
  }

  function turned(of: (radians: number) => number): IModelMeasure {
    if (unit !== undefined && unit !== "degrees")
      throw new RangeError(`${name} reads degrees, not ${unit || "a ratio"}`);
    return { value: of((value % 360) * (Math.PI / 180)), unit: "" };
  }

  function angle(radians: number): IModelMeasure {
    return { value: plain(radians).value * (180 / Math.PI), unit: "degrees" };
  }
}
