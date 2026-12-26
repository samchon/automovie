import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Whether a compiled part is the named part of a declaration, or a copy of it where a repeat stands it up. */
export function showsPart<Id extends string, D extends string>(
  { repeats }: Pick<IAutoMovieModelDeclaration<Id, D>, "repeats">,
  declared: string,
  compiled: string | null,
): boolean {
  if (compiled === null) return false;
  const row = repeats?.find(({ parts }) => (parts as readonly string[] | undefined)?.includes(declared));
  return row
    ? compiled.startsWith(declared + (row.separator ?? "-")) && compiled.endsWith(row.tail ?? "")
    : compiled === declared;
}
