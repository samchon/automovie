import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import type { IContactSpan } from "./IContactSpan";

/** The seconds of every relation that comes to pass, by their begin. */
export function listContactSpans(
  { staging, schedule }: AutoMovieKinematicsContactPlacing.IProps,
): readonly IContactSpan[] {
  const { seconds } = schedule;
  const last: number = seconds[1]!;
  return staging.statements
    .flatMap((
      { statement, from, to, cuts },
      number,
    ): readonly IContactSpan[] => {
      if (statement.type !== "relation") return [];
      const begin: number = seconds[from]!;
      const called: readonly number[] = Array.from(cuts, (cut) => seconds[cut]!);
      const end: number = Math.min(last, seconds[to]!, ...called);
      return begin <= end && called.every((second) => second > begin)
        ? [{ statement: number, from: begin, to: end }]
        : [];
    })
    .sort((a, b) => a.from - b.from);
}
