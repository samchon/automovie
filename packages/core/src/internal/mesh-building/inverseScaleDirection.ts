import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieBinary64Dyadic,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IScaledRatio } from "./IScaledRatio";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const decomposeFiniteBinary64 = AutoMovieGeometryMath.decomposeFiniteBinary64;

/* Keep the normal's direction when a reciprocal scale loses magnitude. */
export function inverseScaleDirection(
  normal: IAutoMovieVector3,
  scale: IAutoMovieVector3,
): IAutoMovieVector3 {
  const ratios: IScaledRatio[] = (["x", "y", "z"] as const).map(
    (axis: "x" | "y" | "z"): IScaledRatio => {
      const numerator: IAutoMovieBinary64Dyadic =
        decomposeFiniteBinary64(normal[axis]);
      const denominator: IAutoMovieBinary64Dyadic =
        decomposeFiniteBinary64(scale[axis]);
      return {
        value: Number(numerator.significand) / Number(denominator.significand),
        exponent: numerator.exponent - denominator.exponent,
      };
    },
  );
  let common: number = -Infinity;
  for (const ratio of ratios)
    if (ratio.value !== 0) common = Math.max(common, ratio.exponent);
  function read({ value, exponent }: IScaledRatio): number {
    if (value === 0) return value;
    const power: number = exponent - common;
    return power < -1022
      ? value * powBinary64(2, -1022) * powBinary64(2, power + 1022)
      : value * powBinary64(2, power);
  }
  return { x: read(ratios[0]!), y: read(ratios[1]!), z: read(ratios[2]!) };
}
