import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_LID_RING } from "../../eye-rig/HUMAN_LID_RING";

interface ICurves {
  /** Angular abscissa before aligning the middle section with the pupil. */
  readonly station: (index: number) => number;
  /** Gaussian falloff at a distance in local crease widths. */
  readonly relief: (distance: number) => number;
}

/** The two eyes share the angular grid even when their openings differ. */
export function prepareHumanLidCurves(
  paired: boolean,
  math: Pick<typeof AutoMovieGeometryMath, "cos" | "exp"> = AutoMovieGeometryMath,
): ICurves {
  const count: number = HUMAN_LID_RING.stations / 2;
  const station = (index: number): number =>
    (1 - math.cos(Math.PI * (index + 0.5) / count)) / 2;
  const relief = (distance: number): number => math.exp(-(distance * distance));
  if (!paired) return { station, relief };
  const grid: readonly number[] = Array.from({ length: count }, (_, i) => station(i));
  return { station: (index) => grid[index]!, relief };
}
