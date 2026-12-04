import type { IAutoMovieHumanTrunkClosure, IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkContext, IAutoMovieHumanTrunkState } from "@automovie/interface";
import { AutoMovieHumanTrunkKeys } from "../../../generation/AutoMovieHumanTrunkKeys";
import { AutoMovieHumanTrunkTapes } from "../../../generation/AutoMovieHumanTrunkTapes";

export function girthAt(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
  y: number,
  reliefs: IAutoMovieHumanTrunkClosure.Reliefs,
): number {
  const col: IAutoMovieHumanTrunkColumn.IColumn =
    AutoMovieHumanTrunkKeys.column(ctx, st);

  return AutoMovieHumanTrunkTapes.hull(
    AutoMovieHumanTrunkTapes.points(col.at(y), reliefs(col)),
  );
}
