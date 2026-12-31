import type { ILoftComposition } from "./ILoftComposition";
import { LOFT_ROOM } from "./LOFT_ROOM";
import { blendLoftReadings } from "./blendLoftReadings";
import { resolveLoftBlendDetail } from "./resolveLoftBlendDetail";

/** Take one solid away from another at a point, with a round of this radius along the rim. */
export function cutLoftReading(
  reading: ILoftComposition.IReading,
  cut: ILoftComposition.IReading,
  radius: number,
  detail?: number,
): ILoftComposition.IReading {
  const negDist: number = -reading.distance;
  if (negDist <= cut.distance && cut.distance - negDist >= radius) {
    // Check whether a gap fill between -reading and cut is impossible without cloning parts.
    let minCell: number = Infinity;
    for (let i: number = 0; i < reading.parts.length; ++i)
      minCell = Math.min(minCell, reading.parts[i]!.part.solid.detail);
    for (let i: number = 0; i < cut.parts.length; ++i)
      minCell = Math.min(minCell, cut.parts[i]!.part.solid.detail);
    const localCell: number = resolveLoftBlendDetail(detail, minCell);
    if (negDist + cut.distance >= 2 * LOFT_ROOM * localCell) return reading;
  }
  return {
    ...negate(
      blendLoftReadings(
        negate(reading),
        cut,
        radius,
        false,
        undefined,
        undefined,
        undefined,
        detail,
      ),
    ),
    hold: reading.hold,
  };
}

function negate(reading: ILoftComposition.IReading): ILoftComposition.IReading {
  return {
    distance: -reading.distance,
    hold: reading.hold,
    fold: reading.fold,
    parts: reading.parts.map((entry) => ({ ...entry, weight: -entry.weight })),
  };
}
