import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IContactSpan } from "./IContactSpan";
import type { IStandingContact } from "./IStandingContact";
import type { IStatedDirection } from "./IStatedDirection";
import { readDirections } from "./readDirections";
import { touchesGround } from "./touchesGround";

/**
 * Read where a relation keeps its frames on each other, from the numbers that it holds and from those
 * at which it rests, or `null` when one of the level ones is not known or its end hangs above.
 *
 * @param values The six numbers at which it rests. Absent, none does.
 * @param heading Its turn about `+Y`, degrees, for one that the relation leaves open.
 */
export function readStanding(
  staging: IAutoMovieResolvedStaging, schedule: IAutoMovieResolvedSchedule, span: IContactSpan,
  values?: Float64Array, heading: number = Number.NaN,
): IStandingContact | null {
  const resolved = staging.statements[span.statement]!;
  const { statement } = resolved;
  if (statement.type !== "relation") return null;
  const directions: readonly IStatedDirection[] = readDirections(
    resolved,
    schedule.seconds,
    span,
  );
  const [x, turn, z] = [0, 4, 2].map((index): number => {
    const { type, least } = directions[index]!;
    if (type === "rested") return values?.[index] ?? Number.NaN;
    return type === "held" && least !== null ? least : Number.NaN;
  }) as [number, number, number];
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  if (
    !touchesGround(directions[1]!, statement.tolerance?.distance ?? staging.staging.tolerance.distance)
  )
    return null;
  return {
    statement: span.statement,
    x,
    z,
    turn: Number.isFinite(turn) ? turn : heading,
  };
}
