import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import type { IContactSpan } from "./IContactSpan";
import { listDirections } from "./listDirections";

/** The seconds of every relation that has a direction at rest and that comes to pass, by their begin. */
export function listContactSpans({ staging, schedule }: AutoMovieKinematicsContactPlacing.IProps): readonly IContactSpan[] {
  const { seconds } = schedule;
  const last: number = seconds[1]!;
  return staging.statements
    .flatMap(({ statement, from, to, cuts }, number): readonly IContactSpan[] => {
      if (statement.type !== "relation" || !listDirections(statement).some(({ type }) => type === "rested")) return [];
      const begin: number = seconds[from]!;
      // A moment that never comes is not a number, and no comparison with it holds.
      const ends: readonly number[] = [seconds[to]!, ...Array.from(cuts, (cut) => seconds[cut]!)].filter((second) => second <= last);
      const end: number = Math.min(last, ...ends);
      const called: boolean = Array.from(cuts).some((cut) => seconds[cut]! <= begin);
      return begin <= end && !called ? [{ statement: number, from: begin, to: end }] : [];
    })
    .sort((a, b) => a.from - b.from);
}
