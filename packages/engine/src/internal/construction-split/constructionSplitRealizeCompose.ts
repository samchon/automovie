import type {
  IAutoMovieConstructionSplit,
  IAutoMovieConstructionSplitCompose,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { IConstructionSplitRealizeFace } from "./IConstructionSplitRealizeFace";
import { deriveConstructionSplitCompose } from "./deriveConstructionSplitCompose";

/*
 * A composed end's derived members (`AutoMovieEngineConstructionSplitCompose.derive`)
 * from the admitted faces, or the refusal.
 */
export function constructionSplitRealizeCompose(
  node: IAutoMovieConstructionSplit,
  declared: IAutoMovieConstructionSplit.ICompose,
  host: IAutoMovieSolidSurface,
  hostStation: number,
  hostBasis: IAutoMovieConstructionSplitCompose.IBasis | null,
  faces: readonly IConstructionSplitRealizeFace[],
): IAutoMovieResult<IAutoMovieConstructionSplitCompose.IDerived> {
  if (hostBasis === null)
    return {
      success: false,
      reason: "the host's end section has no frame",
    };
  const children: IAutoMovieConstructionSplitCompose.IChild[] = [];
  for (const [i, face] of faces.entries()) {
    if (face.read === null)
      return {
        success: false,
        reason: `the child face ${node.children[i]!.partFace}'s facing end section has no frame`,
      };
    children.push(face.read);
  }
  return deriveConstructionSplitCompose({
    compose: declared,
    host: { surface: host, station: hostStation, basis: hostBasis },
    children,
    count: node.count,
  });
}
