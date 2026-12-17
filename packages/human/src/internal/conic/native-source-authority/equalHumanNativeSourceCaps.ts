import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

/**
 * Cap shape and material scope are independent of caller pitch, phase and relief visibility.
 */
export function equalHumanNativeSourceCaps(
  a: IAutoMovieHumanConicLoft.ITip | null | undefined,
  b: IAutoMovieHumanConicLoft.ITip | null | undefined,
): boolean {
  return a === b || (a !== null && a !== undefined && b !== null && b !== undefined &&
    a.from === b.from && a.tip === b.tip && a.own === b.own && a.covered === b.covered &&
    a.rings === b.rings && a.centre?.[0] === b.centre?.[0] && a.centre?.[1] === b.centre?.[1]);
}
