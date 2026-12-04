import { AutoMovieEngineMath } from "@automovie/engine";

import { product } from "./product";
import { NORMAL } from "./NORMAL";
import type { IDyadic } from "./IDyadic";
import { add } from "./add";
import { multiply } from "./multiply";

/**
 * Form a positive local weight without admitting lost subnormal precision.
 * Parameter a: Finite positive first local factor.
 * Parameter b: Finite positive second local factor.
 * Returns: The ordinary normal product or an exact positive subnormal
 * product; null for zero, overflow or inexact subnormal local
 * representation.
 * For nonpositive factors.
 */
export function localProduct(a: number, b: number): number | null {
  if (a <= 0 || b <= 0)
    throw new Error("Local mass products need positive factors");
  const result: number = product(a, b);
  if (result <= 0) return null;
  if (result >= NORMAL) return result;
  const represented: IDyadic =
    AutoMovieEngineMath.decomposeFiniteBinary64(result);
  return add([
    multiply([a, b], AutoMovieEngineMath.decomposeFiniteBinary64),
    { significand: -represented.significand, exponent: represented.exponent },
  ]).significand === 0n
    ? result
    : null;
}
