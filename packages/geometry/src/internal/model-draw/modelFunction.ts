import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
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

const HALF_EPS: number = Number.EPSILON / 2;
const OUTWARD: number = 1 + 4 * Number.EPSILON;
const DEG_PER_RAD: number = 180 / Math.PI;
const RAD_PER_DEG: number = Math.PI / 180;

/** A function of one measure, with the unit of its result. */
export function modelFunction(
  name: IAutoMovieModelDeclaration.IFunction<string>["function"],
  { value, unit, error = 0 }: IModelMeasure,
): IModelMeasure {
  within(error >= 0 && error < Infinity);
  const err: number = error;
  switch (name) {
    case "floor":
      return plain(Math.floor(value), 0);
    case "sqrt": {
      let v: number = value;
      if (v < 0) {
        if (err > 0 && v + err >= 0) v = 0;
        else within(false);
      }
      const res: number = Math.sqrt(v);
      // Rationalize the larger drop at the lower endpoint. A tangent
      // at v alone underestimates the change as the interval nears zero.
      const spread: number = err >= v
        ? Math.sqrt(err) : err / (res + Math.sqrt(v - err));
      const outErr: number = (spread + HALF_EPS * res) * OUTWARD;
      return root(res, 1 / 2, outErr);
    }
    case "cbrt": {
      const evalCbrt = (x: number): number =>
        x === 0 ? x : (x < 0 ? -1 : 1) * powBinary64(Math.abs(x), 1 / 3);
      const res: number = evalCbrt(value);
      const prop: number = err > 0
        ? Math.max(Math.abs(evalCbrt(value - err) - res), Math.abs(evalCbrt(value + err) - res))
        : 0;
      return root(res, 1 / 3, (prop + 2 * Number.EPSILON * Math.abs(res)) * OUTWARD);
    }
    case "exp": {
      const res: number = expBinary64(value);
      const prop: number = err > 0 && err < 0.5 ? res * err * 2 : err > 0 ? res * Math.abs(expBinary64(err) - 1) : 0;
      return plain(res, (prop + 2 * Number.EPSILON * Math.abs(res)) * OUTWARD);
    }
    case "ln": {
      within(value > 0);
      const res: number = logBinary64(value);
      const denom: number = value - err;
      within(denom > 0);
      const outErr: number = (err / denom + 2 * Number.EPSILON * Math.abs(res)) * OUTWARD;
      return plain(res, outErr);
    }
    case "sin":
      return turned(sinBinary64, (res: number): number => (err * RAD_PER_DEG + 4 * Number.EPSILON * Math.max(1, Math.abs(res))) * OUTWARD);
    case "cos":
      return turned(cosBinary64, (res: number): number => (err * RAD_PER_DEG + 4 * Number.EPSILON * Math.max(1, Math.abs(res))) * OUTWARD);
    case "tan":
      return turned(tanBinary64, (res: number): number => {
        // The tangent addition formula bounds either sign of the input
        // error until the interval can contain a pole.
        within(err < 90);
        const turn: number = err > 0 ? tanBinary64(err * RAD_PER_DEG) * OUTWARD : 0;
        const denominator: number = 1 - Math.abs(res) * turn;
        within(denominator > 0);
        const spread: number = turn * (1 + res * res) / denominator;
        return (spread + 4 * Number.EPSILON * Math.max(1, Math.abs(res))) * OUTWARD;
      });
    case "asin":
    case "acos": {
      const inverse = name === "asin" ? asinBinary64 : acosBinary64;
      // Subtract the domain endpoint first. Subtracting the error from
      // the input can round an actual miss back to exactly one.
      within(Math.abs(value) - 1 <= err);
      const v: number = Math.max(-1, Math.min(1, value));
      const rad: number = inverse(v);
      let prop: number = 0;
      if (err > 0) {
        const lo: number = v - err <= -1 ? -1 : adjacentFloat64(v - err, false);
        const hi: number = v + err >= 1 ? 1 : adjacentFloat64(v + err, true);
        prop = Math.max(Math.abs(inverse(lo) - rad), Math.abs(inverse(hi) - rad));
      }
      return angle(rad, (prop + 4 * Number.EPSILON) * DEG_PER_RAD * OUTWARD);
    }
    case "atan": {
      const rad: number = atanBinary64(value);
      return angle(rad, (err + 4 * Number.EPSILON) * DEG_PER_RAD * OUTWARD);
    }
  }

  function within(held: boolean): void {
    if (!held) throw new RangeError(`${value} has no ${name}`);
  }

  function boundError(outErr: number): number | undefined {
    if (!(outErr >= 0 && outErr < Infinity))
      throw new RangeError(`Cannot bound the rounding of ${name} at ${value}`);
    return outErr > 0 ? outErr : undefined;
  }

  function root(result: number, power: number, outErr: number): IModelMeasure {
    const bounded: number | undefined = boundError(outErr);
    return unit === undefined
      ? (bounded !== undefined ? { value: result, error: bounded } : { value: result })
      : (bounded !== undefined
          ? { value: result, unit: raiseModelUnit(unit, power), error: bounded }
          : { value: result, unit: raiseModelUnit(unit, power) });
  }

  function plain(result: number, outErr: number): IModelMeasure {
    if (unit) throw new RangeError(`${name} reads a plain number, not ${unit}`);
    const bounded: number | undefined = boundError(outErr);
    return bounded !== undefined ? { value: result, unit: "", error: bounded } : { value: result, unit: "" };
  }

  function turned(of: (radians: number) => number, bound: (result: number) => number): IModelMeasure {
    if (unit !== undefined && unit !== "degrees")
      throw new RangeError(`${name} reads degrees, not ${unit || "a ratio"}`);
    const result: number = of((value % 360) * RAD_PER_DEG);
    const outErr: number = bound(result);
    const bounded: number | undefined = boundError(outErr);
    return bounded !== undefined ? { value: result, unit: "", error: bounded } : { value: result, unit: "" };
  }

  function angle(radians: number, outErr: number): IModelMeasure {
    const val: number = plain(radians, 0).value * DEG_PER_RAD;
    const bounded: number | undefined = boundError(outErr);
    return bounded !== undefined ? { value: val, unit: "degrees", error: bounded } : { value: val, unit: "degrees" };
  }
}
