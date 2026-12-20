import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type { IAutoMovieFilmPassPlan } from "@automovie/interface";

import { filmGlareLevels } from "./filmGlareLevels";

/**
 * The film response's targets at a raster: the linear frame with its depth
 * texture and, when the film glares, pyramid levels 1 to the deepest kernel's
 * and an across and output pair per kernel at its level. Each level halves the
 * one above, its sides rounded up.
 */
export function planFilmResponseTargets(
  width: number,
  height: number,
  glare: boolean,
): IAutoMovieFilmPassPlan.ITarget[] {
  const linear: IAutoMovieFilmPassPlan.ITarget = {
    name: "linear",
    width,
    height,
    format: "rgba16f",
    depth: "texture",
  };
  if (!glare) return [linear];

  function target(
    name: "glareLevel" | "glareAcross" | "glareOutput",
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
  const levels: number[] = filmGlareLevels(height);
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
  ];
}
