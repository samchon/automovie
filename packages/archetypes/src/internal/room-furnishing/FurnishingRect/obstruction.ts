import type { IRect } from "./IRect";
import { overlaps } from "./overlaps";

/**
 * Name the first occupied or reserved rectangle this box enters.
 */
export function obstruction(
  box: IRect,
  blocked: ReadonlyMap<string, IRect>,
): string | undefined {
  for (const [id, other] of blocked) if (overlaps(box, other)) return id;
  return undefined;
}
