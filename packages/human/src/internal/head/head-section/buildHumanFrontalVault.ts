import type { AutoMovieVector3Tuple, IAutoMovieLoftRelief } from "@automovie/interface";

import { humanConicReliefMirrored } from "../../conic/conic-relief/humanConicReliefMirrored";

/**
 * Continue the frontal arc through the final scalp cap below the crown.
 * The fitted conic cap alone sits forward of the reference in the final
 * 12 mm below the pole. Keep the lower forehead, pole and occipital
 * profile untouched.
 */
export function buildHumanFrontalVault(
  tip: number,
  axis: AutoMovieVector3Tuple,
): IAutoMovieLoftRelief {
  // Posterior displacement in mm every 2 mm, then lateral attenuation
  // every 0.15 radians from the median plane. Pad the cubic boundaries.
  const sagittal = [
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1.8, 4.8, 7.6, 8.8, 0, 0, 0,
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
