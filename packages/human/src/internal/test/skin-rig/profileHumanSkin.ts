/**
 * Tell in which functions the time of one person's skin goes, from the parameters to the surface.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/profileHumanSkin.ts averageWoman`
 * from packages/human. A second word `body` leaves the join of the parts out and draws only them,
 * and `bind` goes on to the archive.
 * The samples stay in memory. A function's whole time holds that of all it calls.
 */
import type { IAutoMovieHumanParameters } from "@automovie/interface";
import { type Profiler, Session } from "node:inspector";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { prepareArchive } from "../../../executable/prepareHumanSkinArchive";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { joinHumanTestSkin } from "./joinHumanTestSkin";

/** Functions that each list names. */
const LISTED: number = 48;

function main([name, form]: readonly string[]): void {
  const params: IAutoMovieHumanParameters | undefined =
    name && name in HUMAN_TEST_PEOPLE ? HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE].params : HUMAN_CAST[name ?? ""]?.parameters;
  if (!params) throw new Error(`Name a person: ${[...Object.keys(HUMAN_TEST_PEOPLE), ...Object.keys(HUMAN_CAST)].join(", ")}.`);
  const session: Session = new Session();
  session.connect();
  session.post("Profiler.enable");
  session.post("Profiler.start");
  if (form === "bind") {
    const start: number = performance.now();
    const { archive } = prepareArchive({ revision: name, parameters: params, contact: true });
    console.log(`${name}: whole skin ${seconds(performance.now() - start)}, ${archive.byteLength} bytes`);
  } else {
    const { times: [parts, join], surface } = joinHumanTestSkin(params, form !== "body");
    console.log(`${name}: parts ${seconds(parts)}, join ${seconds(join)}, ${(surface?.positions.length ?? 0) / 3} vertices`);
  }
  session.post("Profiler.stop", (_, result): void => { if (result) tell(result.profile); });
  session.disconnect();
}

/** Print the functions with the greatest time of their own and with all that they call. */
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
    console.log([title, ...[...sums].sort(([, a], [, b]) => b - a).slice(0, LISTED).map(([key, time]) => `  ${seconds(time)} ${key}`)].join("\n"));
}

function nameOf({ callFrame: { functionName, url, lineNumber } }: Profiler.ProfileNode): string {
  return `${functionName || "(anonymous)"} ${url.split("/").slice(-1)[0]}:${lineNumber + 1}`;
}

function seconds(milliseconds: number): string {
  return `${(milliseconds / 1000).toFixed(2)} s`;
}

main(process.argv.slice(2));
