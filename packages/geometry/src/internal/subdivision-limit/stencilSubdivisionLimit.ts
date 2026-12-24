import type {
  IAutoMovieSubdivisionCrease,
  IAutoMovieSubdivisionStencil,
} from "@automovie/interface";

import type { ISubdivisionStencilRows } from "../subdivision-fitting/ISubdivisionStencilRows";
import { identitySubdivisionStencils } from "../subdivision-fitting/identitySubdivisionStencils";
import { admitSubdivisionCage } from "../subdivision-refinement/admitSubdivisionCage";
import { limitSubdivisionTopologyRows } from "./limitSubdivisionTopologyRows";
import { stencilSubdivisionGraphLimit } from "./stencilSubdivisionGraphLimit";

/**
 * Prepare Catmull-Clark limit stencils for a consistently wound quad cage.
 *
 * Without creases this uses the smooth and boundary masks of
 * `stencilSubdivisionGraphLimit`. With authored `creases`, it first admits the
 * cage with `admitSubdivisionCage` and composes the limit ring masks of
 * `limitSubdivisionTopologyRows`, so semi-sharp, sharp, corner and dart
 * vertices follow the same rules as `limitSubdivisionLevel`.
 */
export function stencilSubdivisionLimit(
  faces: ReadonlyArray<readonly number[]>,
  count: number,
  creases?: readonly IAutoMovieSubdivisionCrease[],
): IAutoMovieSubdivisionStencil {
  if (creases === undefined || creases.length === 0)
    return stencilSubdivisionGraphLimit(faces, count);
  const level = admitSubdivisionCage({
    positions: new Array<number>(3 * count).fill(0),
    faces,
    creases,
  });
  const { offsets, indices, weights }: ISubdivisionStencilRows =
    limitSubdivisionTopologyRows(
      level.topology,
      identitySubdivisionStencils(count),
    );
  return { count, offsets, indices, weights };
}
