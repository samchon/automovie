import type { IAutoMovieStagingOpponent } from "@automovie/interface";

import type { IPlaceShape } from "./IPlaceShape";
import type { IReachSpot } from "./IReachSpot";

/**
 * Cut the plane of a ground with the balls that a chain reaches from its first joint.
 *
 * @param grown Metres by which the greatest reach is taken longer.
 */
export function reachShapes(
  spots: readonly IReachSpot[], reach: { readonly least: number; readonly most: number }, grown: number,
  body: string, end: string,
): readonly IPlaceShape[] {
  const by = (value: number): IAutoMovieStagingOpponent => ({
    type: "limit",
    body,
    part: end,
    field: "site",
    limit: { value, unit: "m" },
  });
  const [least, most] = [reach.least, reach.most + grown];
  return spots.flatMap(({ x, z, height, far }): readonly IPlaceShape[] => {
    const rise: number = Math.abs(height);
    return [
      ...(far ? [{ type: "inside" as const, x, z, size: rise < most ? Math.sqrt(most * most - rise * rise) : most - rise, by: by(reach.most) }] : []),
      ...(least > rise ? [{ type: "outside" as const, x, z, size: Math.sqrt(least * least - rise * rise), by: by(least) }] : []),
    ];
  });
}
