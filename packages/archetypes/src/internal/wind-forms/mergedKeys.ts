import type { hungKey } from "./hungKey";

type Key = Omit<ReturnType<typeof hungKey>, "open">;

/** The pieces, hinges and contacts of several keys, each by its own name. */
export function mergedKeys(keys: readonly Key[]): Key {
  const merged = <T>(rows: readonly Readonly<Record<string, T>>[]): Record<string, T> =>
    Object.fromEntries(rows.flatMap((row) => Object.entries(row)));
  return {
    pieces: merged(keys.map(({ pieces }) => pieces)),
    moves: merged(keys.map(({ moves }) => moves)),
    sites: merged(keys.map(({ sites }) => sites)),
  };
}
