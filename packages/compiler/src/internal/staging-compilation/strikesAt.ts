import type { IStrike } from "./IStrike";
import type { ITimed } from "./ITimed";
import { strikesOf } from "./strikesOf";

/**
 * List all impacts that a staging declares, by their seconds in order of time.
 *
 * Two statements that bring the same links together at one second declare one impact, that of the
 * stronger one.
 */
export function strikesAt(timed: Pick<ITimed, "staging" | "holders" | "schedule" | "requests" | "touches">): ReadonlyMap<number, readonly IStrike[]> {
  const { statements } = timed.staging;
  const rankOf = ({ statement }: IStrike): number => statements[statement]!.rank ?? Infinity;
  const pairOf = ({ a, b }: IStrike): string => [`${a.body}/${a.link}`, `${b.body}/${b.link}`].sort().join(" ");
  const found: Map<number, IStrike[]> = new Map();
  const all: readonly IStrike[] = [...statements.keys()]
    .flatMap((statement) => strikesOf(timed, statement))
    .sort((a, b) => a.second - b.second || rankOf(a) - rankOf(b) || a.statement - b.statement);
  for (const strike of all) {
    const own: IStrike[] = found.get(strike.second) ?? [];
    if (!own.some((one) => pairOf(one) === pairOf(strike))) own.push(strike);
    found.set(strike.second, own);
  }
  return found;
}
