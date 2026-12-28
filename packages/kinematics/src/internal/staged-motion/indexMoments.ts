import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import { addressKey } from "../staging-reading/addressKey";
import { passKey } from "./passKey";

/**
 * Index only when a frame actually asks for a moment. A name leads through the groups around a
 * cycle and then into its pass, and the first step that a cycle has decides the owner, as in
 * `findEntry`.
 */
export function indexMoments(motion: IAutoMovieStagedMotion) {
  const instant: Times = new Map();
  const begin: Times = new Map();
  const end: Times = new Map();
  const last = new Map<string, number>();
  const owners = new Map<string, string | null>();
  // What holds a group without a pass is itself no cycle. A legacy motion
  // without group timings has only its paths.
  const outside = new Set<string>();
  for (const { statement: { path, passes } } of motion.groups ?? [])
    if (path.length > 1 && passes.length === 0)
      outside.add(path.slice(0, -1).join("/"));

  /** How a reader outside the motion names a statement, or `null` when it cannot. */
  const nameOf = ({ path, passes }: IAutoMovieStagingAddress): IName | null => {
    if (passes.length === 0) return { name: path.join("/"), pass: passKey() };
    // Nothing outside a cycle can name what stands beside its passes.
    if (passes.some((pass): boolean => pass < 0)) return null;
    let depth: number = 0;
    let cycle: string = path[0]!;
    while (outside.has(cycle)) cycle += "/" + path[++depth]!;
    if (path.length < depth + 2) return null;
    const pass: number = passes[0]!;
    last.set(cycle, Math.max(last.get(cycle) ?? 0, pass));
    const groups: readonly string[] = path.slice(0, depth);
    const step: string = [...groups, path[depth + 1]!].join("/");
    const owner = owners.get(step);
    if (owner === undefined) owners.set(step, cycle);
    else if (owner !== cycle) owners.set(step, null);
    return passes.length === 1
      ? {
          name: [...groups, ...path.slice(depth + 1)].join("/"),
          pass: passKey(cycle, pass),
        }
      : null;
  };
  function add(times: Times, { name, pass }: IName, second: number | null): void {
    let byPass = times.get(name);
    if (!byPass) {
      byPass = new Map();
      times.set(name, byPass);
    }
    if (!byPass.has(pass)) byPass.set(pass, second);
  }

  const instants = new Set<string>();
  for (const { statement, second } of motion.instants) {
    const name = nameOf(statement);
    if (name === null) continue;
    instants.add(addressKey(statement));
    add(instant, name, second);
  }
  const begun = new Set<string>();
  for (const { kind, statement, second } of motion.events) {
    const name = nameOf(statement);
    if (
      name === null ||
      kind === "impact" ||
      kind === "instant" ||
      !statement.path.length
    )
      continue;
    const key = addressKey(statement);
    if (instants.has(key)) continue;
    // A change that lasts has two events of the same kind.
    if (kind === "end" || (kind === "change" &&
      begun.has(key)))
      add(end, name, second);
    else {
      begun.add(key);
      add(begin, name, second);
    }
  }
  for (const { statement } of motion.relations) nameOf(statement);
  return { instant, begin, end, last, owners };
}

/** How a reader outside the motion names a statement. */
interface IName {
  readonly name: string;

  /** The key of its pass, by `passKey`. */
  readonly pass: string;
}

/** Seconds by the names a reader outside the motion can use, and then by the pass. */
type Times = Map<string, Map<string, number | null>>;
