import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkContext,
  IAutoMovieHumanTrunkState,
} from "@automovie/interface";

import { humanTrunkColumnCreate } from "../trunk-column/humanTrunkColumnCreate";
import { humanTrunkKeys } from "./humanTrunkKeys";

/**
 * The column of a state.
 *
 * @param ctx The context.
 * @param st The state.
 * @returns The column.
 */
export function humanTrunkKeysColumn(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
): IAutoMovieHumanTrunkColumn.IColumn {
  return humanTrunkColumnCreate(
    humanTrunkKeys(ctx, st),
    ctx.fixed.crotch,
    ctx.soft,
  );
}
