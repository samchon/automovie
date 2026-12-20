import { AutoMovieGeometryConstructionSplitOperations } from "../../operations/AutoMovieGeometryConstructionSplitOperations";
import { AutoMovieGeometryResultOperations } from "../../operations/AutoMovieGeometryResultOperations";
import type {
  IAutoMovieConstructionSplit,
  IAutoMovieConstructionSplitCompose,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { IConstructionSplitRealizeFace } from "./IConstructionSplitRealizeFace";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const deriveConstructionSplitCompose = AutoMovieGeometryConstructionSplitOperations.deriveConstructionSplitCompose;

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
): IAutoMovieResult<IAutoMovieConstructionSplitCompose.IDerived, IAutoMovieGeometryError, null> {
  if (hostBasis === null)
    return refuseGeometry("construction", "the host's end section has no frame");
  const children: IAutoMovieConstructionSplitCompose.IChild[] = [];
  for (const [i, face] of faces.entries()) {
    if (face.read === null)
      return refuseGeometry("construction", `the child face ${node.children[i]!.partFace}'s facing end section has no frame`);
    children.push(face.read);
  }
  return deriveConstructionSplitCompose({
    compose: declared,
    host: { surface: host, station: hostStation, basis: hostBasis },
    children,
    count: node.count,
  });
}
