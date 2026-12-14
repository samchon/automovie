import type { IAutoMovieGaitTable } from "@automovie/interface";

/**
 * Prepare the head's signed pitch. Support and bob timing give two beats per
 * stride, while lead timing gives one.
 */
export function stridePrepareHeadPitch(
  timing: IAutoMovieGaitTable.INod["timing"],
  halfRange: number,
  reference: number,
): (turns: number) => number {
  const single: number = 2 * Math.PI;
  const double: number = 4 * Math.PI;
  if (timing === "support")
    return (turns: number): number =>
      -halfRange * Math.cos(double * (turns - reference));
  if (timing === "bob")
    return (turns: number): number => -halfRange * Math.cos(double * turns);
  return (turns: number): number =>
    halfRange * Math.cos(single * (turns - reference));
}
