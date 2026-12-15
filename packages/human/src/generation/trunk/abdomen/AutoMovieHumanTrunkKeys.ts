import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkContext,
  IAutoMovieHumanTrunkFeatures,
  IAutoMovieHumanTrunkKey,
  IAutoMovieHumanTrunkKeys,
  IAutoMovieHumanTrunkState,
} from "@automovie/interface";

import { humanTrunkKeys } from "../../../internal/trunk/trunk-keys/humanTrunkKeys";
import { humanTrunkKeysColumn } from "../../../internal/trunk/trunk-keys/humanTrunkKeysColumn";
import { humanTrunkKeysHeights } from "../../../internal/trunk/trunk-keys/humanTrunkKeysHeights";
import { humanTrunkKeysSites } from "../../../internal/trunk/trunk-keys/humanTrunkKeysSites";

/**
 * The column of a solve's state: the landmark heights the paths move, the
 * keys at the landmark stations, the column through them and what the
 * features stand on. A function of the context and the state alone.
 */
export namespace AutoMovieHumanTrunkKeys {
  /**
   * The landmark heights, kept apart so the sections stay ordered: the waist
   * between the buttock and the axilla, the fold under the bust point by the
   * breast's lower pole, and the high hip midway.
   *
   * @param ctx The context.
   * @param st The state.
   * @returns The waist, fold, bust and high hip heights, mm.
   */
  export function heights(
    ctx: IAutoMovieHumanTrunkContext,
    st: IAutoMovieHumanTrunkState,
  ): IAutoMovieHumanTrunkKeys.Heights {
    return humanTrunkKeysHeights(ctx, st);
  }

  /**
   * The column's keys at the landmark stations.
   *
   * @param ctx The context.
   * @param st The state.
   * @returns The keys by rising height, from the crotch to the neck's ring.
   */
  export function keys(
    ctx: IAutoMovieHumanTrunkContext,
    st: IAutoMovieHumanTrunkState,
  ): IAutoMovieHumanTrunkKey[] {
    return humanTrunkKeys(ctx, st);
  }

  /**
   * The column of a state.
   *
   * @param ctx The context.
   * @param st The state.
   * @returns The column.
   */
  export function column(
    ctx: IAutoMovieHumanTrunkContext,
    st: IAutoMovieHumanTrunkState,
  ): IAutoMovieHumanTrunkColumn.IColumn {
    return humanTrunkKeysColumn(ctx, st);
  }

  /**
   * What the features stand on, for a state and its column.
   *
   * @param ctx The context.
   * @param st The state.
   * @param col The column.
   * @returns The landmark heights and the tapes that size the features.
   */
  export function sites(
    ctx: IAutoMovieHumanTrunkContext,
    st: IAutoMovieHumanTrunkState,
    col: IAutoMovieHumanTrunkColumn.IColumn,
  ): IAutoMovieHumanTrunkFeatures.ISites {
    return humanTrunkKeysSites(ctx, st, col);
  }
}
