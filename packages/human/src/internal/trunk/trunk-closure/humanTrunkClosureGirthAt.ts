import type { IAutoMovieHumanTrunkClosure, IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkContext, IAutoMovieHumanTrunkState } from "@automovie/interface";
import { humanTrunkTapesPoints } from "../trunk-tapes/humanTrunkTapesPoints";
import { humanTrunkKeysColumn } from "../trunk-keys/humanTrunkKeysColumn";
import { humanTrunkTapesHull } from "../trunk-tapes/humanTrunkTapesHull";

/**
 * A section's tape at a height on a state, reliefs included.
 *
 * @param ctx The context.
 * @param st The state.
 * @param y Height, mm.
 * @param reliefs The reliefs of the column at that state.
 * @returns The hull girth, mm.
 */
export function humanTrunkClosureGirthAt(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
  y: number,
  reliefs: IAutoMovieHumanTrunkClosure.Reliefs,
): number {
  const col: IAutoMovieHumanTrunkColumn.IColumn =
    humanTrunkKeysColumn(ctx, st);

  return humanTrunkTapesHull(
    humanTrunkTapesPoints(col.at(y), reliefs(col)),
  );
}
