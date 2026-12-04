import type { IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkContext, IAutoMovieHumanTrunkState } from "@automovie/interface";
import { AutoMovieHumanTrunkColumn } from "../../../generation/AutoMovieHumanTrunkColumn";

import { keys } from "./keys";

export function column(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
): IAutoMovieHumanTrunkColumn.IColumn {
  return AutoMovieHumanTrunkColumn.create(
    keys(ctx, st),
    ctx.fixed.crotch,
    ctx.soft,
  );
}
