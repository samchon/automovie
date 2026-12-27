import { type Profiler, Session } from "node:inspector";

/** Functions that each list names. */
const LISTED: number = 36;

/**
 * Do some work under the sampling profiler, and print the functions with the greatest
 * time of their own and with all that they call. The samples stay in memory.
 */
export function tellHumanProfile<Result>(work: () => Result): Result {
  const session: Session = new Session();
  session.connect();
  session.post("Profiler.enable");
  session.post("Profiler.start");
  const result: Result = work();
  session.post("Profiler.stop", (_, stopped): void => { if (stopped) tell(stopped.profile); });
  session.disconnect();
  return result;
}

function tell({ nodes, samples = [], timeDeltas = [] }: Profiler.Profile): void {
  const byId: Map<number, Profiler.ProfileNode> = new Map(nodes.map((node) => [node.id, node]));
  const above: Map<number, number> = new Map(nodes.flatMap(({ id, children = [] }) => children.map((child) => [child, id] as const)));
  const spent: Map<number, number> = new Map();
  samples.forEach((id, i): void => { spent.set(id, (spent.get(id) ?? 0) + timeDeltas[i]! / 1000); });
  const [own, whole]: [Map<string, number>, Map<string, number>] = [new Map(), new Map()];
  const add = (sums: Map<string, number>, key: string, time: number): void => { sums.set(key, (sums.get(key) ?? 0) + time); };
  for (const [id, time] of spent) {
    const seen: Set<string> = new Set();
    for (let at: number | undefined = id; at !== undefined; at = above.get(at)) {
      const key: string = nameOf(byId.get(at)!);
      if (at === id) add(own, key, time);
      if (!seen.has(key)) add(whole, key, time);
      seen.add(key);
    }
  }
  for (const [title, sums] of [["own time", own], ["with all it calls", whole]] as const)
    console.log([title, ...[...sums].sort(([, a], [, b]) => b - a).slice(0, LISTED)
      .map(([key, time]) => `  ${(time / 1000).toFixed(2)} s ${key}`)].join("\n"));
}

function nameOf({ callFrame: { functionName, url, lineNumber } }: Profiler.ProfileNode): string {
  return `${functionName || "(anonymous)"} ${url.split("/").slice(-1)[0]}:${lineNumber + 1}`;
}
