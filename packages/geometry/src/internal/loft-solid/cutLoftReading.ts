import type { ILoftComposition } from "./ILoftComposition";
import { blendLoftReadings } from "./blendLoftReadings";

/** Take one solid away from another at a point, with a round of this radius along the rim. */
export function cutLoftReading(
  reading: ILoftComposition.IReading, cut: ILoftComposition.IReading, radius: number,
): ILoftComposition.IReading {
  return {
    ...negate(blendLoftReadings(negate(reading), { ...cut, bare: 1 }, radius, false)),
    hold: reading.hold,
  };
}

function negate(reading: ILoftComposition.IReading): ILoftComposition.IReading {
  return {
    distance: -reading.distance,
    hold: reading.hold,
    fold: reading.fold,
    bare: reading.bare,
    parts: reading.parts.map((entry) => ({ ...entry, weight: -entry.weight })),
  };
}
