import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

/*
 * Numeric family controls form a binding, independently of display density/features.
 */
export function equalHumanNativeSourceControls(a: IAutoMovieHumanConicLoft.IFamily, b: IAutoMovieHumanConicLoft.IFamily): boolean {
  return a.values.length === b.values.length &&
    a.values.every((row: number[], f: number): boolean =>
      row.length === b.values[f]!.length && row.every((v: number, k: number): boolean => v === b.values[f]![k])) &&
    a.knots.length === b.knots.length &&
    a.knots.every((s: number, k: number): boolean => s === b.knots[k]) &&
    JSON.stringify(a.layout) === JSON.stringify(b.layout);
}
