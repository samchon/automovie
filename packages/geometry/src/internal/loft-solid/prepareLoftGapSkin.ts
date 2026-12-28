import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftGapSkin } from "./ILoftGapSkin";

/** Set a reading up to be compared with those of other skins at its point. */
export function prepareLoftGapSkin(reading: ILoftComposition.IReading): ILoftGapSkin {
  let cell: number = Infinity;
  for (const { part } of reading.parts) cell = Math.min(cell, part.solid.detail);
  return { reading, cell, slope: null };
}
