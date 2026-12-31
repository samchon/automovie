import type {
  IAutoMovieResolvedCycle,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import type { IReadingDecisions } from "./IReadingDecisions";
import { addressKey } from "./addressKey";

/**
 * Find what was decided when a staging was read, by the addresses of what it then held.
 *
 * A taken group owns a statement or a moment, or it changed nothing. The begin of each pass
 * after the first one is a moment with the number of that pass, and the last of them ends
 * the last pass.
 */
export function recallDecisions(
  { statements, moments, cycles }: IAutoMovieResolvedStaging,
): IReadingDecisions {
  let held: IPath | undefined;
  const open: ReadonlyMap<string, IAutoMovieResolvedCycle> = new Map(
    cycles.map((cycle) => [addressKey(cycle.address), cycle]),
  );
  return {
    groups: (
      { path, passes }: IAutoMovieStagingAddress,
      ids: readonly string[],
    ): readonly number[] | null => {
      const choice = findPath(path);
      if (!choice) return null;
      const taken = ids.findIndex((id) => findPass(choice.next.get(id), passes) !== undefined);
      return taken < 0 ? null : [taken];
    },
    ran: (cycle: IAutoMovieStagingAddress, beside: boolean): number | null => {
      if (open.has(addressKey(cycle))) return null;
      const begun = findPass(findPath(cycle.path), cycle.passes)?.last ?? 0;
      return Math.max(0, beside ? begun - 1 : begun);
    },
    needed: (cycle: IAutoMovieStagingAddress): number | null => open.get(addressKey(cycle))?.passes ?? null,
  };

  function findPath(path: readonly string[]): IPath | undefined {
    if (!held) {
      held = { next: new Map(), passes: [] };
      for (const { address } of statements) add(held, address);
      for (const { statement } of moments) if (statement) add(held, statement);
    }
    let at: IPath | undefined = held;
    for (const id of path) {
      at = at.next.get(id);
      if (!at) break;
    }
    return at;
  }
}

/** Each enclosing path holds a reference to the pass sequence, never a copy of it. */
function add(at: IPath, { path, passes }: IAutoMovieStagingAddress): void {
  at.passes.push(passes);
  for (const id of path) {
    let child = at.next.get(id);
    if (!child) at.next.set(id, (child = { next: new Map(), passes: [] }));
    child.passes.push(passes);
    at = child;
  }
}

/** Index the passes only for paths that are actually asked about. */
function findPass(path: IPath | undefined, passes: readonly number[]): IPass | undefined {
  if (!path) return undefined;
  if (!path.index) {
    path.index = { next: new Map(), last: 0 };
    for (const sequence of path.passes) {
      let prefix = path.index;
      for (const pass of sequence) {
        prefix.last = Math.max(prefix.last, pass);
        let child = prefix.next.get(pass);
        if (!child) prefix.next.set(pass, (child = { next: new Map(), last: 0 }));
        prefix = child;
      }
    }
  }
  let at: IPass | undefined = path.index;
  for (const pass of passes) {
    at = at.next.get(pass);
    if (!at) break;
  }
  return at;
}

interface IPath {
  readonly next: Map<string, IPath>;
  readonly passes: (readonly number[])[];
  index?: IPass;
}

interface IPass {
  readonly next: Map<number, IPass>;
  last: number;
}
