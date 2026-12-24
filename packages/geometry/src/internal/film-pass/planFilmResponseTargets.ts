import type {
  IAutoMovieFilmOptics,
  IAutoMovieFilmPassPlan,
} from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { filmGlareLevels } from "./filmGlareLevels";

/**
 * The film response's targets at a raster: the linear frame with its depth
 * texture and, when kernels spread light, pyramid levels 1 to the deepest
 * kernel's, an across and output pair per kernel at its level, and the kernels'
 * weighted sum at the full raster. Each level halves the one above, its sides
 * rounded up.
 */
export function planFilmResponseTargets(
  width: number,
  height: number,
  kernels: readonly IAutoMovieFilmOptics.IGlareKernel[],
): IAutoMovieFilmPassPlan.ITarget[] {
  const linear: IAutoMovieFilmPassPlan.ITarget = {
    name: "linear",
    width,
    height,
    format: "rgba16f",
    depth: "texture",
  };
  if (kernels.length === 0) return [linear];

  function target(
    name: "glareLevel" | "glareAcross" | "glareOutput" | "glareSum",
    level: number,
  ): IAutoMovieFilmPassPlan.ITarget {
    return {
      name,
      width: Math.ceil(width / powBinary64(2, level)),
      height: Math.ceil(height / powBinary64(2, level)),
      format: "rgba16f",
      depth: null,
    };
  }
  const levels: number[] = filmGlareLevels(height, kernels);
  return [
    linear,
    ...Array.from(
      { length: Math.max(...levels) },
      (_: unknown, index: number): IAutoMovieFilmPassPlan.ITarget =>
        target("glareLevel", index + 1),
    ),
    ...levels.flatMap((level: number): IAutoMovieFilmPassPlan.ITarget[] => [
      target("glareAcross", level),
      target("glareOutput", level),
    ]),
    target("glareSum", 0),
  ];
}
