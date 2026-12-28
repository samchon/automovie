import type { ITimed } from "../leg-solving/ITimed";
import type { IStrike } from "./IStrike";
import { strikesOf } from "./strikesOf";

/**
 * List all impacts that a staging declares, by their seconds in order of time.
 *
 * Two statements that bring the same links together at one second declare one impact, that of the
 * stronger one.
 */
export function strikesAt(
  timed: Pick<ITimed, "staging" | "holders" | "schedule" | "requests" | "touches">,
): ReadonlyMap<number, readonly IStrike[]> {
  const { statements } = timed.staging;
  const rankOf = ({ statement }: IStrike): number => statements[statement]!.rank ??
    Infinity;
  // The same two links make one pair, whichever of them strikes.
  const pairOf = ({ a, b }: IStrike): string => {
    const [one, other] = [
      `${a.body}/${a.link}`,
      `${b.body}/${b.link}`,
    ] as const;
    return one < other ? `${one} ${other}` : `${other} ${one}`;
  };
  const found: Map<number, IStrike[]> = new Map();
  const seenPairs: Map<number, Set<string>> = new Map();
  const all: readonly IStrike[] = [...statements.keys()]
    .flatMap((statement) => strikesOf(timed, statement))
    .sort((a, b) => a.second - b.second || rankOf(a) - rankOf(b) || a.statement - b.statement);
  for (const strike of all) {
    let pairs: Set<string> | undefined = seenPairs.get(strike.second);
    let own: IStrike[] | undefined = found.get(strike.second);
    if (pairs === undefined || own === undefined) {
      pairs = new Set();
      own = [];
      seenPairs.set(strike.second, pairs);
      found.set(strike.second, own);
    }
    const key: string = pairOf(strike);
    if (pairs.has(key)) continue;
    pairs.add(key);
    own.push(strike);
  }
  return found;
}
