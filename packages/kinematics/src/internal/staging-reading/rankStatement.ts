import type { AutoMovieStagingRank } from "@automovie/interface";

import { DEFAULT_RANKS } from "./DEFAULT_RANKS";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { PlainFrame } from "./PlainFrame";
import type { PlainStatement } from "./PlainStatement";

/** The rank of a wish, by the defaults of `AutoMovieStagingRank` where it states none. `null` for what is no wish. */
export function rankStatement(
  { ordinals }: Pick<IReading, "ordinals">,
  { segments }: IReadingEntry,
  statement: PlainStatement,
): AutoMovieStagingRank | null {
  if (
    statement.type !== "relation" &&
    statement.type !== "goal" &&
    statement.type !== "path" &&
    statement.type !== "keys"
  )
    return null;
  if (statement.rank !== undefined) return statement.rank;
  if (statement.type === "relation") return DEFAULT_RANKS.relation;
  if (statement.type === "goal") {
    const { aim } = statement;
    if (aim.type === "frame" ? isMass(aim.frame) : aim.measure.type === "support" ||
      (aim.measure.type === "distance" && (isMass(aim.measure.from) || isMass(aim.measure.to)))) return DEFAULT_RANKS.balance;
  }
  return DEFAULT_RANKS.other +
    (ordinals.get(segments.join(".")) ??
    ordinals.size);
}

/** Whether a frame is a centre of mass, or lies beside one. */
function isMass(frame: PlainFrame): boolean {
  return frame.type === "mass" ||
    (frame.type === "offset" &&
    isMass(frame.from));
}
