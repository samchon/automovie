import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** The control points of a curve between its ends, from none to two. */
export function listGarmentBends({
  bend,
}: Pick<
  IAutoMovieGarmentDeclaration.IRun,
  "bend"
>): readonly IAutoMovieGarmentDeclaration.Point[] {
  return bend === undefined
    ? []
    : typeof bend === "string" || "x" in bend
      ? [bend]
      : bend;
}
