import type { IAutoMovieStagingAddress } from "@automovie/interface";

/** What tells the begin, the end or another stated moment of one occurrence from all others. */
export function ownMomentKey(
  { path, passes }: IAutoMovieStagingAddress,
  what: string,
): string {
  return `${path.join("/")} ${passes.join(" ")} ${what}`;
}
