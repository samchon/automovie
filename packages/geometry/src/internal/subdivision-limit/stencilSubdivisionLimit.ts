import type {
  IAutoMovieSubdivisionCrease,
  IAutoMovieSubdivisionStencil,
} from "@automovie/interface";

import type { ISubdivisionStencilRows } from "../subdivision-fitting/ISubdivisionStencilRows";
import { identitySubdivisionStencils } from "../subdivision-fitting/identitySubdivisionStencils";
import { admitSubdivisionCage } from "../subdivision-refinement/admitSubdivisionCage";
import { limitSubdivisionTopologyRows } from "./limitSubdivisionTopologyRows";

/**
 * Prepare Catmull-Clark limit stencils for a consistently wound quad cage.
 *
 * The rows are those of `limitSubdivisionTopologyRows`, so smooth, boundary,
 * semi-sharp, sharp, corner and dart vertices follow the same rules as
 * `limitSubdivisionLevel`.
 */
export function stencilSubdivisionLimit(
  faces: ReadonlyArray<readonly number[]>,
  count: number,
  creases?: readonly IAutoMovieSubdivisionCrease[],
): IAutoMovieSubdivisionStencil {
  for (const [f, face] of faces.entries())
    if (face.length !== 4) throw new Error(`fit face ${f} is not a quad`);
  const source: ISubdivisionStencilRows = identitySubdivisionStencils(count);
  // A cage without a vertex has no level.
  const { offsets, indices, weights }: ISubdivisionStencilRows = count === 0
    ? source
    : limitSubdivisionTopologyRows(
        admitSubdivisionCage({
          positions: new Array<number>(3 * count).fill(0),
          faces,
          ...(creases && { creases }),
        }).topology,
        source,
      );
  return { count, offsets, indices, weights };
}
