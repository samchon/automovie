import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieLoftRelief } from "@automovie/interface";

import type { IHumanEyelidArches } from "../eyelid-port/IHumanEyelidArches";
import { sampleHumanEyelidArches } from "../eyelid-port/sampleHumanEyelidArches";

/**
 * The supratarsal crease follows the upper ciliary arch in the head chart.
 * The phase endpoints are material measurements at the two canthi.
 *
 * ESTIMATE. At the pupil the reference neutral profile turns back about
 * 1.1 mm between 4 and 7 mm above the eye centre. Place the fold two
 * margin thicknesses above the arch. Fit the depth on the cubic control
 * lattice and fade over both canthi, leaving the lash margin untouched.
 */
export function buildHumanUpperLidFold(
  arches: IHumanEyelidArches,
  station: number,
  phases: readonly [number, number],
  thickness: number,
  axis: AutoMovieVector3Tuple,
): IAutoMovieLoftRelief {
  // Resolve the steep medial approach at the same pitch as the vertical
  // profile. A control per authored landmark undersamples that turn on
  // the uniform phase lattice when the landmarks cluster at the canthi.
  const pitch = thickness / 2;
  const span = arches.upper.at(-1)![0] - arches.upper[0]![0];
  const intervals = Math.max(arches.upper.length - 1, Math.ceil(span / pitch));
  const arch = sampleHumanEyelidArches(arches, intervals);
  const start = Math.min(...arches.upper.map((p) => p[1])) - pitch;
  const end = Math.max(...arches.upper.map((p) => p[1])) + 4 * thickness;
  const rows = 3 + Math.ceil((end - start) / pitch);
  const step = (phases[1] - phases[0]) / intervals;
  const columns = intervals + 5;
  const heights: number[] = new Array(rows * columns).fill(0);
  for (let j = 1; j < intervals; ++j) {
    const centre = arch[intervals - j]![1] + 2 * thickness;
    // Meet the surrounding skin with zero slope at both canthi.
    const taper = Math.sin(Math.PI * j / intervals) ** 2;
    for (let i = 3; i < rows - 3; ++i) {
      const distance = (start + (i - 1) * pitch - centre) / thickness;
      if (Math.abs(distance) < 1)
        heights[i * columns + j + 2] = thickness * taper * AutoMovieGeometryMath.pow(1 - distance ** 2, 4);
    }
  }
  return {
    name: "trunk.upperLid",
    stations: { start: station + start, end: station + start + (rows - 3) * pitch },
    phases: { start: phases[0] - 2 * step, end: phases[1] + 2 * step },
    axis, rows, columns, heights,
  };
}
