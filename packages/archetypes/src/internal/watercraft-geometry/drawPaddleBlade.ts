import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { IPaddleBladeStation } from "./IPaddleBladeStation";

/**
 * Build one thin blade from shoulder to tip, tapered in silhouette, as a
 * convex panel per outline span and side. The center ridge sets each half's
 * dihedral across the local Z axis.
 */
export function drawPaddleBlade<Id extends string, Dimension extends string>(
  builder: AutoMovieArchetypeBuilder<Id, Dimension>,
  name: string,
  start: number,
  direction: number,
  length: number,
  width: number,
  ridge: number,
  color: string,
): void {
  // The blade's 9 mm thickness and its outline stations are authored.
  const thickness: number = 0.009;
  const stations: readonly IPaddleBladeStation[] = [
    { u: 0, radius: 0.022, rise: 0 },
    { u: 0.31, radius: width / 2, rise: ridge },
    { u: 0.84, radius: width * 0.47, rise: ridge * 0.82 },
    { u: 1, radius: width * 0.33, rise: ridge * 0.18 },
  ];
  stations.reduce(
    (
      from: IPaddleBladeStation,
      to: IPaddleBladeStation,
      i: number,
    ): IPaddleBladeStation => {
      for (const side of [-1, 1])
        builder.convex(
          `${name}-${i - 1}-${side}`,
          [from, to].flatMap(({ u, radius, rise }): IAutoMovieVector3[] => {
            const x: number = start + direction * length * u;
            return [
              AutoMovieCoreVector3.create(x, rise, 0),
              AutoMovieCoreVector3.create(x, 0, side * radius),
              AutoMovieCoreVector3.create(x, rise - thickness, 0),
              AutoMovieCoreVector3.create(x, -thickness, side * radius),
            ];
          }),
          undefined,
          { color },
        );
      return to;
    },
  );
}
