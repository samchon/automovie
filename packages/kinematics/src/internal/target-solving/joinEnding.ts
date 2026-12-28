import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import type { IPoseSolids } from "./IPoseSolids";
import type { solidsAt } from "./solidsAt";

/**
 * The solids of a pose that serves both sides of a second, with the gaps of the meetings that end there.
 *
 * The movement behind the second no longer knows these meetings, and the pose still belongs to them.
 * Of two gaps between the same solids the wider one counts, and what a goal asks stays beside it.
 * A meeting that begins there needs nothing here, because the movement behind has it.
 */
export function joinEnding(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  solidsOf: ReturnType<typeof solidsAt>,
): ReturnType<typeof solidsAt> {
  return (second, side, open, alternate, tell, known) => {
    const found: IPoseSolids | null = solidsOf(second, side, open, alternate, tell, known);
    const ends = ({ statement, from, to }: IAutoMovieResolvedStatement): boolean =>
      statement.type === "meeting" && seconds[to] === second && seconds[from]! < second;
    if (side === "left" || !staging.statements.some(ends)) return found;
    const before: IPoseSolids | null = solidsOf(second, "left", open, alternate, tell, known);
    const ended: Pairs = before?.solids.pairs.filter(({ statement }) =>
      statement !== null && ends(staging.statements[statement]!)) ?? [];
    if (before === null || ended.length === 0) return found;
    if (found === null) return { ...before, solids: { ...before.solids, pairs: ended } };
    const isGoal = ({ statement }: Pair): boolean =>
      statement !== null && staging.statements[statement]!.statement.type === "goal";
    const added: Pairs = ended.filter((one) => !found.solids.pairs.some((other) => !isGoal(other) && covers(other, one)));
    const pairs: Pairs = [
      ...found.solids.pairs.filter((one) => isGoal(one) || !added.some((other) => covers(other, one))),
      ...added,
    ];
    return {
      ...found,
      solids: {
        ...found.solids,
        pairs,
        first: found.solids.first.map((begin, body) => (begin < 0 ? before.solids.first[body]! : begin)),
      },
    };
  };
}

/** Whether a pair keeps the same solids at least as far apart as another one does. */
function covers({ pair: { a, b, gap } }: Pair, { pair: other }: Pair): boolean {
  return gap >= other.gap && ((a === other.a && b === other.b) || (a === other.b && b === other.a));
}

type Pairs = IPoseSolids["solids"]["pairs"];
type Pair = Pairs[number];
