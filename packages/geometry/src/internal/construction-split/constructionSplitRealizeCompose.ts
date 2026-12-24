import type {
  IAutoMovieConstructionSplit,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionSplitCompose,
} from "../../geometry/construction/IAutoMovieConstructionSplitCompose";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import type { IPreparedConstructionSkinCut } from "../construction-skin/IPreparedConstructionSkinCut";
import type { IConstructionSplitRealizeFace } from "./IConstructionSplitRealizeFace";
import { deriveConstructionSplitCompose } from "./deriveConstructionSplitCompose";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/*
 * A composed end's derived members (`AutoMovieGeometryConstructionSplitCompose.derive`)
 * from the admitted faces, or the refusal.
 */
export function constructionSplitRealizeCompose(
  node: IAutoMovieConstructionSplit,
  declared: IAutoMovieConstructionSplit.ICompose,
  host: IAutoMovieSolidSurface,
  hostStation: number,
  hostBasis: IAutoMovieConstructionSplitCompose.IBasis | null,
  faces: readonly IConstructionSplitRealizeFace[],
  preparedCuts?: IPreparedConstructionSkinCut[],
): IAutoMovieResult<IAutoMovieConstructionSplitCompose.IDerived, IAutoMovieGeometryError, null> {
  if (hostBasis === null)
    return refuseGeometry("construction", "the host's end section has no frame");
  const children: IAutoMovieConstructionSplitCompose.IChild[] = [];
  for (const [i, face] of faces.entries()) {
    if (face.read === null)
      return refuseGeometry("construction", `the child face ${node.children[i]!.partFace}'s facing end section has no frame`);
    children.push(face.read);
  }
  return deriveConstructionSplitCompose(
    {
      compose: declared,
      host: { surface: host, station: hostStation, basis: hostBasis },
      children,
      count: node.count,
    },
    preparedCuts,
  );
}
