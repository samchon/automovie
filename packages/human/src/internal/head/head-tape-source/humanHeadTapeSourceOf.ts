import { AutoMovieCoreLoftViewSource } from "@automovie/core";
import type {
  IAutoMovieHumanHeadTapeSource,
  IAutoMovieLoftViewSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

/**
 * Admit the actual complete original field once, without lofting.
 */
export function humanHeadTapeSourceOf(
  part: IAutoMovieViewPart,
): IAutoMovieHumanHeadTapeSource.IReader {
  const admitted: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieCoreLoftViewSource.create(part);
  if (admitted === null || !admitted.success)
    throw new Error(
      `Head tape has no admitted direct original source: ${part.name}`,
    );
  return { part, source: admitted.value };
}
