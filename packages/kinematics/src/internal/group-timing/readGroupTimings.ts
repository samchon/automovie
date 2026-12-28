import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

/**
 * Read when each of some groups begins and ends in a finished motion, or `null` where nothing of it happened.
 *
 * A group has no events of its own. Its ends are the instants `begin` and `end` that
 * stand directly in it. Where one is missing or was not reached, the first second of a
 * begin, an instant or an impact below the group counts, and the last second of an end,
 * an instant or an impact. Where only one end is known, both are that second.
 *
 * All passes of a cycle inside a group belong to it. The motion is read once for all groups, because
 * the path of an event names every group around it.
 *
 * @param groups The groups, each with one pass for each cycle around it.
 */
export function readGroupTimings(
  { instants, events }: Pick<IAutoMovieStagedMotion, "instants" | "events">,
  groups: readonly IAutoMovieStagingAddress[],
): readonly (IAutoMovieMotionInterval | null)[] {
  if (groups.length === 0) return [];
  const read: readonly IRead[] = groups.map(() => ({
    first: Infinity,
    last: -Infinity,
  }));
  const root: IPathNode = { children: new Map(), passes: null };
  for (let number: number = 0; number < groups.length; ++number) {
    const { path, passes } = groups[number]!;
    let node: IPathNode = root;
    for (let i: number = 0; i < path.length; ++i) {
      const part: string = path[i]!;
      let next: IPathNode | undefined = node.children.get(part);
      if (next === undefined) {
        next = { children: new Map(), passes: null };
        node.children.set(part, next);
      }
      node = next;
    }
    let passNode: IPassNode =
      node.passes ?? (node.passes = { children: new Map(), group: -1 });
    for (let i: number = 0; i < passes.length; ++i) {
      const pass: number = passes[i]!;
      let next: IPassNode | undefined = passNode.children.get(pass);
      if (next === undefined) {
        next = { children: new Map(), group: -1 };
        passNode.children.set(pass, next);
      }
      passNode = next;
    }
    passNode.group = number;
  }

  for (const { statement: { path, passes }, kind, second } of events) {
    if (
      kind !== "begin" &&
      kind !== "end" &&
      kind !== "instant" &&
      kind !== "impact"
    )
      continue;
    let node: IPathNode | undefined = root;
    const limit: number = path.length - 1;
    for (let length: number = 1; length <= limit; ++length) {
      node = node.children.get(path[length - 1]!);
      if (node === undefined) break;
      let passNode: IPassNode | undefined = node.passes ?? undefined;
      if (passNode === undefined) continue;
      const maxCycles: number = Math.min(length, passes.length);
      for (let cycles: number = 0; cycles <= maxCycles; ++cycles) {
        if (passNode.group !== -1) {
          const own: IRead = read[passNode.group]!;
          if (kind !== "end" && second < own.first) own.first = second;
          if (kind !== "begin" && second > own.last) own.last = second;
        }
        if (cycles === maxCycles) break;
        passNode = passNode.children.get(passes[cycles]!);
        if (passNode === undefined) break;
      }
    }
  }
  for (const { statement: { path, passes }, second } of instants) {
    const name: string | undefined = path.at(-1);
    if (second === null || (name !== "begin" && name !== "end")) continue;
    let node: IPathNode | undefined = root;
    for (let i: number = 0; i < path.length - 1; ++i) {
      node = node.children.get(path[i]!);
      if (node === undefined) break;
    }
    let passNode: IPassNode | undefined = node?.passes ?? undefined;
    for (let i: number = 0; passNode !== undefined && i < passes.length; ++i)
      passNode = passNode.children.get(passes[i]!);
    if (passNode !== undefined && passNode.group !== -1)
      read[passNode.group]![name] = second;
  }
  return read.map(({ begin, end, first, last }) => {
    const start: number | null = begin ?? (first < Infinity ? first : null);
    const stop: number | null = end ?? (last > -Infinity ? last : null);
    const known: number | null = start ?? stop;
    return known === null ? null : { start: known, end: stop ?? known };
  });
}

interface IPathNode {
  readonly children: Map<string, IPathNode>;
  passes: IPassNode | null;
}

interface IPassNode {
  readonly children: Map<number, IPassNode>;
  group: number;
}

/** What the motion says about one group so far. */
interface IRead {
  /** Second of the instant `begin` that stands directly in it. */
  begin?: number;

  /** Second of the instant `end` that stands directly in it. */
  end?: number;

  /** The first second at which something below it begins or happens. */
  first: number;

  /** The last second at which something below it ends or happens. */
  last: number;
}
