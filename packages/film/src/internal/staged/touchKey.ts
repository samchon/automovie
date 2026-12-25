import type { IAutoMovieStagedEvent } from "@automovie/interface";

/**
 * One key for all touches of the same bodies at the same second.
 *
 * A grip by several relations begins several times at once and is one contact.
 */
export function touchKey(
  { second, bodies }: Pick<IAutoMovieStagedEvent, "second" | "bodies">,
): string {
  return `${second}:${[...new Set(bodies)].sort((a, b): number => a - b).join()}`;
}
