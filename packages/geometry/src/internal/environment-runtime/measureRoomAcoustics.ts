import type { IAutoMovieEnvironmentRoomFace } from "@automovie/interface";

import type { IRoomOpenSide } from "./IRoomOpenSide";
import { measureRegionVolume } from "./measureRegionVolume";

/**
 * Measure enclosed volume (m³) and total interior surface area (m²) from
 * inward-facing room or enclosed-region faces and open sides (#8812 / #8835).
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
  const measured = measureRegionVolume(faces);
  const enclosed: boolean =
    openSides.length === 0 && measured.volumeCubicMeters > 1e-12;
  return {
    enclosed,
    volumeCubicMeters: enclosed ? measured.volumeCubicMeters : 0,
    surfaceSquareMeters: measured.surfaceSquareMeters,
    faces,
    openSides,
  };
}
