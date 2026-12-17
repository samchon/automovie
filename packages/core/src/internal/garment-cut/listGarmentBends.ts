import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** The control points of a run between its ends, from none to two. */
export function listGarmentBends({
  bend,
}: Pick<
  IAutoMovieGarmentDeclaration.IRun,
  "bend"
>): readonly IAutoMovieGarmentDeclaration.IPoint[] {
  return bend === undefined ? [] : "x" in bend ? [bend] : bend;
}
