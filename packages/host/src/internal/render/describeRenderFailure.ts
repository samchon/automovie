import type { IAutoMovieError } from "@automovie/interface";

import { describeCliFinding } from "../text/describeCliFinding";
import { formatCount } from "../text/formatCount";

/**
 * Write a failed render for the terminal: its findings, then the report that
 * holds them all.
 *
 * @param report The report's path, or null when none could be written.
 * @param shown How many findings are written when a report holds the rest;
 *   the default is chosen for reading.
 */
export function describeRenderFailure(
  errors: readonly IAutoMovieError[],
  report: string | null,
  shown: number = 20,
): string {
  const written: readonly IAutoMovieError[] =
    report === null ? errors : errors.slice(0, shown);
  const rest: number = errors.length - written.length;
  return [
    ...written.map(describeCliFinding),
    ...(rest === 0 ? [] : [`${formatCount(rest, "more finding")} in the report:`]),
    ...(report === null ? [] : [report]),
  ]
    .map((line: string): string => `${line}\n`)
    .join("");
}
