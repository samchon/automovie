import { AutoMovieEngineLoftViewSource } from "@automovie/engine";
import type { IAutoMovieHumanHeadTapeSource, IAutoMovieLoftViewSource, IAutoMovieViewPart } from "@automovie/interface";

export function of(
  part: IAutoMovieViewPart,
): IAutoMovieHumanHeadTapeSource.IReader {
  const admitted: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieEngineLoftViewSource.create(part);
  if (admitted === null || admitted.source === null)
    throw new Error(
      `Head tape has no admitted direct original source: ${part.name}`,
    );
  return { part, source: admitted.source };
}
