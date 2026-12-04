import { AutoMovieEngineLoftViewSource } from "@automovie/engine";
import type { IAutoMovieLoftViewSource, IAutoMovieResult, IAutoMovieViewPart } from "@automovie/interface";

import { fail } from "./fail";
import type { Field } from "./Field";

/*
 * Retain the full original source, refusing unavailable direct fullness
 * explicitly.
 */
export function prepare(part: IAutoMovieViewPart): IAutoMovieResult<Field> {
  const result: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieEngineLoftViewSource.create(part);
  if (result === null)
    return fail(
      `${part.name}: gluteal contact needs the actual prepared direct-fullness source.`,
    );
  if (result.source === null)
    return fail(`${part.name}: ${JSON.stringify(result.diagnostics)}`);
  return { success: true, value: { part, source: result.source } };
}
