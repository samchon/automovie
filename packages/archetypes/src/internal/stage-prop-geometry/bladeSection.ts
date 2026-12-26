import type { IAutoMovieModelDeclaration, IAutoMovieSweep } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";

/**
 * A four-edged section across local Y whose ground faces are hollow between the edges.
 *
 * @param thick Full size along X.
 * @param wide Full size along Z.
 * @param hollow Where the middle of a face lies between the axis, 0, and a corner's own place,
 *   1. A flat face has 0.5.
 */
export function bladeSection<D extends string>(
  thick: IDetailForm.Length<D>,
  wide: IDetailForm.Length<D>,
  hollow: number,
): IAutoMovieModelDeclaration.IBind<IAutoMovieSweep.IStation["section"], D> {
  return {
    type: "polygon",
    points: CORNERS.map(([z, x]) => {
      const share: number = 0.5 * (z !== 0 && x !== 0 ? hollow : 1);
      return { x: scaled(z * share, wide), y: scaled(x * share, thick) };
    }),
  };
}

/** The corners and the middles of the faces counterclockwise, along Z and X. */
const CORNERS = [
  [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1],
] as const;
