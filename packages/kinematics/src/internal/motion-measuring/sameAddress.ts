import type { IAutoMovieStagingAddress } from "@automovie/interface";

/** Whether two addresses name one occurrence of one statement. */
export function sameAddress(
  a: IAutoMovieStagingAddress,
  b: IAutoMovieStagingAddress,
): boolean {
  return (
    a.path.length === b.path.length &&
    a.passes.length === b.passes.length &&
    a.path.every((id, index) => id === b.path[index]) &&
    a.passes.every((pass, index) => pass === b.passes[index])
  );
}
