import type {
  IAutoMovieModelDeclaration,
  IAutoMovieSweep,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { BLADE_CORNERS } from "./BLADE_CORNERS";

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
    points: BLADE_CORNERS.map(([z, x]) => {
      const share = scaled<D>(0.5, z !== 0 && x !== 0 ? hollow : 1);
      return { x: scaled(scaled<D>(z, share), wide), y: scaled(scaled<D>(x, share), thick) };
    }),
  };
}
