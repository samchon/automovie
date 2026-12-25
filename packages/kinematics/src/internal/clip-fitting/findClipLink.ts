import type { IClipLink } from "./IClipLink";

/** The number of a link of the recording, -1 for its world. */
export function findClipLink(
  links: readonly IClipLink[],
  id: string | null,
): number {
  return id === null ? -1 : links.findIndex((link) => link.id === id);
}
