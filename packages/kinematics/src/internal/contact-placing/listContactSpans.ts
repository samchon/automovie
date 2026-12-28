import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import type { IContactSpan } from "./IContactSpan";

/** The seconds of every relation that comes to pass, by their begin. */
export function listContactSpans(
  { staging, schedule, relations }: AutoMovieKinematicsContactPlacing.IProps,
): readonly IContactSpan[] {
  const { seconds } = schedule;
  const last: number = seconds[1]!;
  const spans: IContactSpan[] = [];
  for (const number of relations ?? staging.statements.keys()) {
    const { statement, from, to, cuts } = staging.statements[number]!;
    if (statement.type !== "relation") continue;
    const begin = seconds[from]!;
    let end = Math.min(last, seconds[to]!);
    let cut = false;
    for (const moment of cuts) {
      const at = seconds[moment]!;
      if (at <= begin) { cut = true; break; }
      end = Math.min(end, at);
    }
    if (!cut && begin <= end) spans.push({ statement: number, from: begin, to: end });
  }
  return spans.sort((a, b) => a.from - b.from || a.statement - b.statement);
}
