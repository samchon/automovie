import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IReading } from "./IReading";
import { addDuration } from "./addDuration";
import { goalWindow } from "./goalWindow";
import { tieMoments } from "./tieMoments";

/**
 * Give each approach the time that its way takes at least. One that sets out at the very moment
 * of its wish has no way, so it asks for no time.
 *
 * What ties two moments may be declared behind the statement that names them, so this comes after
 * all statements were read.
 */
export function boundWays(reading: IReading, statements: IAutoMovieResolvedStatement[]): void {
  const { approaches, staging } = reading;
  let ties: ReturnType<typeof tieMoments> | undefined;
  const isOneMoment = (from: number, to: number): boolean =>
    (ties ??= tieMoments(reading))(from, to);
  let events: Set<number> | undefined;
  function atEvent(moment: number): boolean {
    ties ??= tieMoments(reading);
    const { representative } = ties;
    if (events === undefined) {
      events = new Set<number>();
      for (const entry of reading.numbered)
        if (entry.node.type === "instant" && entry.node.at?.type === "event")
          events.add(representative(entry.moment));
    }
    return events.has(representative(moment));
  }
  for (let i = 0; i < statements.length; ++i) {
    const resolved: IAutoMovieResolvedStatement = statements[i]!;
    if (resolved.statement.type === "goal")
      statements[i] = goalWindow(reading, resolved, isOneMoment, atEvent);
  }
  for (const { address, from, to, later } of approaches)
    addDuration(reading, address, from, to, later + (isOneMoment(from, to) ? 0 : staging.tolerance.time));
}
