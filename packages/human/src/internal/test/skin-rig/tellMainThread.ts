/**
 * Worker that samples the main thread and tells in which functions its time goes, after a message or at the latest after the
 * seconds of its data. The main thread may be busy all the while, and at the limit the process ends.
 *
 * Node loads this file itself, so it imports nothing of the package.
 */
import { writeSync } from "node:fs";
import { type Profiler, Session } from "node:inspector";
import { parentPort, workerData } from "node:worker_threads";

/** Functions that each list names. */
const LISTED: number = 48;

const session: Session = new Session();
session.connectToMainThread();
session.post("Profiler.enable");
session.post("Profiler.start");
const limit: NodeJS.Timeout = setTimeout((): void => {
  end(`Stopped after ${workerData} s.`, true);
}, 1000 * (workerData as number));
parentPort!.once("message", (): void => {
  clearTimeout(limit);
  end("Ran to its end.", false);
});

function end(how: string, kill: boolean): void {
  // An answer that is awaited does not keep the worker alive.
  const awaited: NodeJS.Timeout = setInterval((): void => {}, 1000);
  session.post("Profiler.stop", (_, result): void => {
    clearInterval(awaited);
    // The busy main thread would hold back the console of a worker.
    if (result) writeSync(1, `${how}\n${tell(result.profile)}\n`);
    if (kill) process.kill(process.pid);
  });
}

/** List the functions with the greatest time of their own and with all that they call. */
function tell({ nodes, samples = [], timeDeltas = [] }: Profiler.Profile): string {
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
  return ([["own time", own], ["with all it calls", whole]] as const).map(([title, sums]) =>
    [title, ...[...sums].sort(([, a], [, b]) => b - a).slice(0, LISTED).map(([key, time]) => `  ${(time / 1000).toFixed(2)} s ${key}`)].join("\n")).join("\n");
}

function nameOf({ callFrame: { functionName, url, lineNumber } }: Profiler.ProfileNode): string {
  return `${functionName || "(anonymous)"} ${url.split("/").slice(-1)[0]}:${lineNumber + 1}`;
}
