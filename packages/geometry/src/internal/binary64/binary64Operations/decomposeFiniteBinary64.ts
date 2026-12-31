import { type IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { decomposeBinary64Word } from "../decomposeBinary64Word";
import { readBinary64Word } from "../readBinary64Word";

/**
 * Decompose a finite binary64 value exactly into `significand * 2 ** exponent`.
 *
 * Normal values include the implicit leading bit. Subnormals and both zeros use
 * exponent -1074.
 */
export function decomposeFiniteBinary64(
  value: number,
): IAutoMovieBinary64Dyadic {
  if (value === 0) return { significand: 0n, exponent: -1074 };
  return decomposeBinary64Word(readBinary64Word(value));
}
