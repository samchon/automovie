import type { AutoMovieVector3Tuple, IAutoMovieLoftRelief } from "@automovie/interface";

import { humanConicReliefMirrored } from "../../conic/conic-relief/humanConicReliefMirrored";

/**
 * ESTIMATE. Continue the frontal arc through the last scalp ring.
 * The neutral reference retreats progressively in the final 30 mm
 * below the crown. The fitted cap alone flattens at the ring before
 * turning sharply. Keep the original pole and occipital profile.
 */
export function buildHumanFrontalVault(
  tip: number,
  axis: AutoMovieVector3Tuple,
): IAutoMovieLoftRelief {
  // Posterior displacement in mm every 2 mm, then lateral attenuation
  // every 0.15 radians from the median plane. Pad the cubic boundaries.
  const sagittal = [
    0, 0, 0, 0.2, 0.4, 0.7, 1, 1.4, 1.85, 2.45, 3.55, 4.95, 6.8, 8.2, 7.2, 0, 0, 0,
  ];
  const transverse = [0, 0, 0, 0.04, 0.18, 0.46, 0.75, 0.94, 1];
  const rows = sagittal.length;
  const columns = 2 * transverse.length - 1;
  const span = 0.15 * (transverse.length - 2);
  return {
    name: "trunk.frontalVault",
    stations: { start: tip - 2 * (rows - 3), end: tip },
    phases: { start: -span, end: span },
    axis, rows, columns,
    heights: humanConicReliefMirrored(
      rows, columns, sagittal.flatMap((x) => transverse.map((weight) => weight * x)),
    ),
  };
}
