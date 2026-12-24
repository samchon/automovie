import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { addressKey } from "./addressKey";

/**
 * Name the movement in which some statements do not exist, by their addresses.
 *
 * The order in which they are given does not count, and another reading of the staging gives the
 * same name as long as the same statements are left out. When a choice or a cycle has added some,
 * `earlierWorld` finds what the movement was called before.
 *
 * @param silent Numbers of the statements that are left out, at least one.
 */
export function worldName(
  { statements }: Pick<IAutoMovieResolvedStaging, "statements">,
  silent: ReadonlySet<number>,
): string {
  // The order of the code units, which is the same in every language of the machine.
  return JSON.stringify(
    Array.from(silent, (number) => addressKey(statements[number]!.address)).sort(
      (a, b) => (a < b ? -1 : a > b ? 1 : 0),
    ),
  );
}
export namespace worldName {
  /** The movement of the bases, the ways and the additions alone. No list of addresses is called so. */
  export const BASE: string = "base";
}
