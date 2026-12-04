import type { IAutoMovieHumanShoulderGirdle, IAutoMovieHumanTrunkSection } from "@automovie/interface";

export function section(
  input: IAutoMovieHumanShoulderGirdle.IInput,
  y: number,
): IAutoMovieHumanTrunkSection {
  const s: IAutoMovieHumanTrunkSection = input.column.at(y);

  return y >= input.line.from
    ? { ...s, width: input.line.at(Math.min(y, input.line.to)).value }
    : s;
}
