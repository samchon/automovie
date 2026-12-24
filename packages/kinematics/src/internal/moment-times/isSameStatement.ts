import type { IAutoMovieStagingAddress } from "@automovie/interface";

/** Whether two addresses name one occurrence of one statement. No address names none. */
export function isSameStatement(
  a: IAutoMovieStagingAddress | null,
  b: IAutoMovieStagingAddress | null,
): boolean {
  return (
    a !== null &&
    b !== null &&
    a.path.length === b.path.length &&
    a.passes.length === b.passes.length &&
    a.path.every((id: string, at: number): boolean => id === b.path[at]) &&
    a.passes.every((pass: number, at: number): boolean => pass === b.passes[at])
  );
}
