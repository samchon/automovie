import type {
  IAutoMovieHumanShoulderGirdle,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

/**
 * The girdle's section measures at a height: the column's, with the half
 * width the trapezius line gives from the shoulder point up.
 *
 * @param input The column and the line.
 * @param y Height, mm.
 * @returns The measures.
 */
export function humanShoulderGirdleSection(
  input: IAutoMovieHumanShoulderGirdle.IInput,
  y: number,
): IAutoMovieHumanTrunkSection {
  const s: IAutoMovieHumanTrunkSection = input.column.at(y);

  return y >= input.line.from
    ? { ...s, width: input.line.at(Math.min(y, input.line.to)).value }
    : s;
}
