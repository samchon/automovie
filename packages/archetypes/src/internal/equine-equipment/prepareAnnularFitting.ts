import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";

import { ANNULAR_FITTING_SEGMENTS } from "./ANNULAR_FITTING_SEGMENTS";

/**
 * Prepare one fitting's cell geometry in a common frame with the axis along
 * local +Y. Its inner and outer wall faces are tangent at the stated radii.
 */
export function prepareAnnularFitting(
  inner: number,
  outer: number,
  width: number,
): readonly AutoMovieArchetypeConvexCell.ICell[] {
  const angle: number = (2 * Math.PI) / ANNULAR_FITTING_SEGMENTS;
  const corner: number = 1 / Math.cos(angle / 2);
  return Array.from(
    { length: ANNULAR_FITTING_SEGMENTS },
    (_: unknown, i: number): AutoMovieArchetypeConvexCell.ICell => {
      const points: IAutoMovieVector3[] = [];
      for (const radius of [inner, outer])
        for (const direction of [(i - 0.5) * angle, (i + 0.5) * angle])
          for (const y of [-width / 2, width / 2])
            points.push({
              x: radius * corner * Math.cos(direction),
              y,
              z: radius * corner * Math.sin(direction),
            });
      return AutoMovieArchetypeConvexCell.of(points);
    },
  );
}
