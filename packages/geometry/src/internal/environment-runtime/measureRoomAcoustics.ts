import type { IAutoMovieEnvironmentRoomFace } from "@automovie/interface";

import type { IRoomOpenSide } from "./IRoomOpenSide";
import { measureRegionVolume } from "./measureRegionVolume";

/**
 * Measure enclosed volume (m³) and total interior surface area (m²) from
 * inward-facing room or enclosed-region faces and open sides (#8812 / #8835).
 *
 * Skips volume triple-product accumulation when `openSides.length > 0` already
 * proves the region is not enclosed.
 */
export function measureRoomAcoustics(
  faces: readonly IAutoMovieEnvironmentRoomFace[],
  openSides: readonly IRoomOpenSide[] = [],
): {
  readonly enclosed: boolean;
  readonly volumeCubicMeters: number;
  readonly surfaceSquareMeters: number;
  readonly faces: readonly IAutoMovieEnvironmentRoomFace[];
  readonly openSides: readonly IRoomOpenSide[];
} {
  const hasOpenSides: boolean = openSides.length > 0;
  const measured = measureRegionVolume(faces, { skipVolume: hasOpenSides });
  const enclosed: boolean = !hasOpenSides && measured.volumeCubicMeters > 0;
  return {
    enclosed,
    volumeCubicMeters: enclosed ? measured.volumeCubicMeters : 0,
    surfaceSquareMeters: measured.surfaceSquareMeters,
    faces,
    openSides,
  };
}
