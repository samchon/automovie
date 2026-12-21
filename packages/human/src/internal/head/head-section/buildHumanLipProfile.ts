import type { AutoMovieVector3Tuple, IAutoMovieLoftRelief } from "@automovie/interface";

import { humanConicReliefMirrored } from "../../conic/conic-relief/humanConicReliefMirrored";

/**
 * F1 vermilion profile in the mouth frame. Each transverse sketch runs
 * from the midline outwards in 0.04 rad steps. Rows run upwards every
 * 2 mm from 14 mm below stomion to 16 mm above it.
 *
 * ESTIMATE. The neutral profile has its lower crest about 8 mm below
 * the seal and its upper crest 7 mm above it, rising towards the two
 * philtral columns. Shape the forward offsets in mm on the original
 * wall, preserving the chin, contact valley and lateral commissures.
 */
export function buildHumanLipProfile(
  stomion: number,
  axis: AutoMovieVector3Tuple,
): IAutoMovieLoftRelief {
  const flat = [0, 0, 0, 0, 0];
  const sections = [
    flat,
    // Ease out of the labiomental groove without a second negative
    // cut. Move the lateral crest up towards the commissures so the
    // lower border curves around the central pad in frontal view.
    [0.35, 0.3, 0.15, 0.05, 0],
    [0.85, 0.8, 0.55, 0.2, 0.05],
    [1.35, 1.4, 1.1, 0.55, 0.15],
    [1.15, 1.25, 1.2, 0.85, 0.35],
    [0.6, 0.7, 0.85, 0.65, 0.25],
    flat,
    flat,
    flat,
    [0.9, 0.8, 0.6, 0.35, 0.1],
    [1, 1, 0.9, 0.55, 0.2],
    [0.35, 1.1, 1, 0.6, 0.1],
    [-1.2, 0, 0.4, -0.1, 0],
    [-1.45, -0.35, -0.25, -0.35, 0],
    [-0.62, -0.25, -0.3, -0.1, 0],
    flat,
  ];
  const half = [flat, flat, ...sections, flat, flat];
  const columns = 2 * (flat.length + 3) - 1;
  return {
    name: "trunk.vermilion",
    stations: { start: stomion - 16, end: stomion + 18 },
    phases: { start: -0.24, end: 0.24 },
    axis,
    rows: half.length,
    columns,
    heights: humanConicReliefMirrored(
      half.length, columns, half.flatMap((row) => [0, 0, 0, ...row.slice().reverse()]),
    ),
  };
}
