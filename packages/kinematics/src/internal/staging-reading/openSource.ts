import type { IReadSource } from "./IReadSource";

/** A comparison that reads nothing yet, as the last of a list. */
export function openSource(list: IReadSource[]): IReadSource {
  const source: IReadSource = { ends: [], unknowns: [], world: false };
  list.push(source);
  return source;
}
