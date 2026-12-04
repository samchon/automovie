import { AutoMovieEngineLoftViewSource } from "@automovie/engine";
import type { IAutoMovieHumanFootSource, IAutoMovieLoftViewSource, IAutoMovieViewPart } from "@automovie/interface";

export function prepare(
  part: IAutoMovieViewPart,
): IAutoMovieHumanFootSource.IComplete {
  const prepared: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieEngineLoftViewSource.create(part);
  if (prepared === null)
    throw new Error(`${part.name}: direct original fullness is unavailable`);
  if (prepared.source === null)
    throw new Error(`${part.name}: ${JSON.stringify(prepared.diagnostics)}`);
  return { part, field: prepared.source };
}
