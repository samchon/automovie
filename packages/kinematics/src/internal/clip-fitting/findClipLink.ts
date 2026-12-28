import type { IClipLink } from "./IClipLink";

/** Resolve a list of recorded link references, with -1 for the world. */
export function findClipLink(links: readonly IClipLink[]): (id: string | null) => number {
  const names = new Map(links.map(({ id }, index) => [id, index]));
  return (id) => id === null ? -1 : names.get(id) ?? -1;
}
