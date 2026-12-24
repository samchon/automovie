import type { IAutoMovieFilmPassPlan } from "@automovie/interface";

/**
 * The probe bake's targets for a grid of `count` probes: six cube faces side by
 * side with the depth buffer their draws test, and the grid texture of nine
 * spherical-harmonic texels per probe.
 */
export function planFilmProbeTargets(
  count: number,
): [IAutoMovieFilmPassPlan.ITarget, IAutoMovieFilmPassPlan.ITarget] {
  return [
    {
      name: "probeFaces",
      width: 6 * FACE,
      height: FACE,
      format: "rgba32f",
      depth: "buffer",
    },
    {
      name: "probeGrid",
      width: 9,
      height: count,
      format: "rgba32f",
      depth: null,
    },
  ];
}

/** Side of one probe cube face in texels. */
const FACE: number = 32;
