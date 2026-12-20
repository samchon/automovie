import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IStrikeLocator } from "../human-strike/IStrikeLocator";

export function toolGrip(
  locator: IStrikeLocator,
  custody: readonly Reader.ICustody[],
  terminal: number,
): Reader.ICustody | undefined {
  const { tool, row: { entry, performer } } = locator;
  if (!tool?.side) return undefined;
  const site: string = tool.side === "left" ? "gripLeft" : "gripRight";
  let grip: Reader.ICustody | undefined;
  for (const hold of custody) {
    if (hold.prop !== tool.prop) continue;
    const { start, end } = hold.interval;
    if (!(entry === terminal ? end === entry && (start < entry || entry === 0)
      : start <= entry && entry < end)) continue;
    if (grip || hold.moving || hold.carrier !== performer ||
        hold.site !== site || hold.bone !== `${tool.side}Hand`) return undefined;
    grip = hold;
  }
  return grip;
}
