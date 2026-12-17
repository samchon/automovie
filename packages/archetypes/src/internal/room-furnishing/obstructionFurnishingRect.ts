import type { IFurnishingRectRect } from "./IFurnishingRectRect";
import { overlapsFurnishingRect } from "./overlapsFurnishingRect";

/**
 * Name the first occupied or reserved rectangle this box enters.
 */
export function obstructionFurnishingRect(
  box: IFurnishingRectRect,
  blocked: ReadonlyMap<string, IFurnishingRectRect>,
): string | undefined {
  for (const [id, other] of blocked)
    if (overlapsFurnishingRect(box, other)) return id;
  return undefined;
}
