import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";

import type { Direction } from "./Direction";

/** Read the admitted direction of an arc point. */
export function towards(point: readonly [number, number]): Direction {
  const size: number = Math.hypot(point[0], point[1]);
  if (size <= 0)
    throw new AutoMovieEngineLoftAdmissionError(
      "The native primal point has no positive norm.",
    );
  const radial: [number, number] = [point[0] / size, point[1] / size];
  return { p: [point[0], point[1]], radial, turn: [-radial[1], radial[0]] };
}
