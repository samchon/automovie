import type { AutoMovieStagingRank } from "@automovie/interface";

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
  if (statement.type === "relation") return RELATION;
  if (statement.type === "goal") {
    const { aim } = statement;
    if (aim.type === "frame" ? isMass(aim.frame) : aim.measure.type === "support" ||
      (aim.measure.type === "distance" && (isMass(aim.measure.from) || isMass(aim.measure.to)))) return BALANCE;
  }
  return FIRST + (ordinals.get(segments.join(".")) ?? ordinals.size);
}

/** Rank of a relation that states none. */
const RELATION: AutoMovieStagingRank = 100;

/** Rank of a wish for a centre of mass or for support that states none. */
const BALANCE: AutoMovieStagingRank = 300;

/** Rank of the first other wish that states none. The next ones follow one by one. */
const FIRST: AutoMovieStagingRank = 1000;

/** Whether a frame is a centre of mass, or lies beside one. */
function isMass(frame: PlainFrame): boolean {
  return frame.type === "mass" ||
    (frame.type === "offset" &&
    isMass(frame.from));
}
