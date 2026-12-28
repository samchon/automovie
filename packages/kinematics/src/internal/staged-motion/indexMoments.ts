import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import { addressKey } from "../staging-reading/addressKey";

/** Index only when a frame actually asks for a moment. The owner of a name is
 * decided before looking up the pass or descending into a group, as in findEntry.
 */
export function indexMoments(motion: IAutoMovieStagedMotion) {
  const instant: Times = new Map();
  const begin: Times = new Map();
  const end: Times = new Map();
  const last = new Map<string, number>();
  const owners = new Map<string, string | null>();
  // A second enclosing group without a pass proves the outer one is not
  // a cycle. A legacy motion without group timings has only its paths.
  const outside = new Set<string>();
  for (const { statement: { path, passes } } of motion.groups ?? [])
    if (path.length === 2 && passes.length === 0) outside.add(path[0]!);

  const note = ({ path, passes }: IAutoMovieStagingAddress): boolean => {
    if (passes.length === 0) return true;
    // Nothing outside a cycle can name what stands beside its passes.
    if (passes.some((pass): boolean => pass < 0)) return false;
    const cycle = path[0]!;
    if (outside.has(cycle) || path.length < 2) return false;
    last.set(cycle, Math.max(last.get(cycle) ?? 0, passes[0]!));
    const id = path[1]!;
    const owner = owners.get(id);
    if (owner === undefined) owners.set(id, cycle);
    else if (owner !== cycle) owners.set(id, null);
    return passes.length === 1;
  };
  function add(
    times: Times,
    { path, passes }: IAutoMovieStagingAddress,
    second: number | null,
  ): void {
    const name = (passes.length ? path.slice(1) : path).join("/");
    let byPass = times.get(name);
    if (!byPass) {
      byPass = new Map();
      times.set(name, byPass);
    }
    if (!byPass.has(passes[0])) byPass.set(passes[0], second);
  }

  const instants = new Set<string>();
  for (const { statement, second } of motion.instants)
    if (note(statement)) {
      instants.add(addressKey(statement));
      add(instant, statement, second);
    }
  const begun = new Set<string>();
  for (const { kind, statement, second } of motion.events) {
    if (
      !note(statement) ||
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
      add(end, statement, second);
    else {
      begun.add(key);
      add(begin, statement, second);
    }
  }
  for (const { statement } of motion.relations) note(statement);
  return { instant, begin, end, last, owners };
}

/** Seconds by the names a reader outside the motion can use. A missing pass is outside cycles. */
type Times = Map<string, Map<number | undefined, number | null>>;
