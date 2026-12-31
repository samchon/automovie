import type { ITouch } from "../contact-resting/ITouch";
import { prepareMeetingReader } from "../contact-resting/prepareMeetingReader";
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
  timed: Inputs & Pick<ITimed, "impacts">,
): Impacts {
  return timed.impacts ? timed.impacts(timed) : collect(timed);
}

type Inputs = Pick<ITimed, "staging" | "holders" | "schedule" | "requests" | "touches">;
type Impacts = ReadonlyMap<number, readonly IStrike[]>;

export namespace strikesAt {
  /** Keep just the last set of sources, without retaining the leg or its other passes. */
  export function prepare(): (timed: Inputs) => Impacts {
    let last: (Inputs & { readonly found: Impacts }) | undefined;
    return (timed) => {
      const { staging, holders, schedule, requests, touches } = timed;
      if (last && last.staging === staging && last.holders === holders &&
          last.schedule === schedule && last.requests === requests && last.touches === touches)
        return last.found;
      const found = collect(timed);
      last = { staging, holders, schedule, requests, ...(touches && { touches }), found };
      return found;
    };
  }
}

function collect(timed: Inputs): Impacts {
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
  const byStatement = new Map<number, ITouch[]>();
  for (const touch of timed.touches ?? []) {
    const statement = touch.relation === -1 ? touch.meeting : touch.relation;
    const group = byStatement.get(statement);
    if (group) group.push(touch);
    else byStatement.set(statement, [touch]);
  }
  const meetings = prepareMeetingReader(timed);
  const all: readonly IStrike[] = [...statements.keys()]
    .flatMap((statement) => strikesOf(timed, statement, byStatement.get(statement) ?? [], meetings))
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
