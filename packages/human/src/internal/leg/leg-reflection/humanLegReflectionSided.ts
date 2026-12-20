import { AutoMovieGeometrySplineCurve } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLegReflection,
} from "@automovie/interface";

import { HUMAN_LEG_SAMPLING_ORDER } from "../leg-sampling/HUMAN_LEG_SAMPLING_ORDER";

/**
 * Control values of canonical in-plane samples on a side.
 *
 * @param local Section points `[x, z, lift]` in the canonical plane, one per
 *   phase.
 * @param sign 1 for the left side, -1 for the right.
 */
export function humanLegReflectionSided(
  local: readonly AutoMovieVector3Tuple[],
  sign: 1 | -1,
): IAutoMovieHumanLegReflection.ISidedResult {
  function read(m: number): AutoMovieVector3Tuple {
    return local[
      sign === 1
        ? m
        : (HUMAN_LEG_SAMPLING_ORDER - m) %
          HUMAN_LEG_SAMPLING_ORDER
    ]!;
  }
  const samples: AutoMovieVector3Tuple[] = local.map(
    (_: AutoMovieVector3Tuple, m: number): AutoMovieVector3Tuple => read(m),
  );
  return {
    coefficients: AutoMovieGeometrySplineCurve.interpolate(
      samples.map((p: AutoMovieVector3Tuple): [number, number] => [
        p[0],
        sign * p[1],
      ]),
    ),
    lift: AutoMovieGeometrySplineCurve.interpolate(
      samples.map((p: AutoMovieVector3Tuple): [number, number] => [p[2], 0]),
    ).slice(0, HUMAN_LEG_SAMPLING_ORDER),
  };
}
