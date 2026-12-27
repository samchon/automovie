import type { IAutoMovieStagingOpponentLimit } from "@automovie/interface";

/** Identity of the bound and its stated demand. Ids can themselves contain slashes. */
export function limitKey(
  { body, part, field, limit, asked }: IAutoMovieStagingOpponentLimit,
): string {
  return JSON.stringify([
    body,
    part,
    field,
    limit.unit,
    String(limit.value),
    asked === undefined ? null : [asked.unit, String(asked.value)],
  ]);
}
