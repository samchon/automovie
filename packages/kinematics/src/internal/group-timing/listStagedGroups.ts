import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagedGroup,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { listsOfPass } from "../staging-reading/listsOfPass";
import { readGroupTimings } from "./readGroupTimings";

/**
 * List when each group, cycle and choice of a staging lasted, in the order in which their
 * statements stand. One in which nothing happened is left out.
 *
 * The groups are found on the way to each occurrence of a statement, so a group in a cycle
 * is listed once for each pass that was read. A statement that lasts to the end of the
 * motion has no event of an end, so none has to be named as open.
 */
export function listStagedGroups(
  { staging, statements }: Pick<IAutoMovieResolvedStaging, "staging" | "statements">,
  motion: Pick<IAutoMovieStagedMotion, "instants" | "events">,
): readonly IAutoMovieStagedGroup[] {
  const byList: Map<
    readonly IAutoMovieStagingStatement[],
    Map<string, IAutoMovieStagingStatement>
  > = new Map();
  const byPass: Map<
    IAutoMovieStagingStatement,
    Map<ReturnType<typeof listsOfPass.fieldOf>, Map<string, IAutoMovieStagingStatement>>
  > = new Map();
  const byChoice: Map<
    IAutoMovieStagingStatement,
    Map<string, readonly IAutoMovieStagingStatement[]>
  > = new Map();

  const indexList = (
    list: readonly IAutoMovieStagingStatement[],
  ): Map<string, IAutoMovieStagingStatement> => {
    let index = byList.get(list);
    if (index === undefined) {
      index = new Map();
      for (const one of list)
        if (!index.has(one.id)) index.set(one.id, one);
      byList.set(list, index);
    }
    return index;
  };
  const indexPass = (
    node: Extract<IAutoMovieStagingStatement, { readonly type: "cycle" }>,
    pass: number | undefined,
  ): Map<string, IAutoMovieStagingStatement> => {
    let passesMap = byPass.get(node);
    if (passesMap === undefined) {
      passesMap = new Map();
      byPass.set(node, passesMap);
    }
    const field = listsOfPass.fieldOf(pass);
    let index = passesMap.get(field);
    if (index === undefined) {
      index = new Map();
      for (const list of listsOfPass(node, pass).lists)
        for (const one of list)
          if (!index.has(one.id)) index.set(one.id, one);
      passesMap.set(field, index);
    }
    return index;
  };
  const choiceStatements = (
    node: Extract<IAutoMovieStagingStatement, { readonly type: "choice" }>,
    taken: string,
  ): readonly IAutoMovieStagingStatement[] => {
    let groupsMap = byChoice.get(node);
    if (groupsMap === undefined) {
      groupsMap = new Map();
      for (const group of node.groups)
        if (!groupsMap.has(group.id)) groupsMap.set(group.id, group.statements);
      byChoice.set(node, groupsMap);
    }
    return groupsMap.get(taken) ?? [];
  };

  const root: IHolderTrie = { path: new Map(), passes: new Map(), seen: false };
  const groups: IAutoMovieStagingAddress[] = [];
  const rootMap: Map<string, IAutoMovieStagingStatement> = indexList(
    staging.statements,
  );
  const record = (
    path: readonly string[],
    length: number,
    passes: readonly number[],
    cycles: number,
  ): void => {
    let node: IHolderTrie = root;
    for (let i: number = 0; i < length; ++i) {
      const part: string = path[i]!;
      let next = node.path.get(part);
      if (next === undefined) {
        next = { path: new Map(), passes: new Map(), seen: false };
        node.path.set(part, next);
      }
      node = next;
    }
    for (let i: number = 0; i < cycles; ++i) {
      const pass: number = passes[i]!;
      let next = node.passes.get(pass);
      if (next === undefined) {
        next = { path: new Map(), passes: new Map(), seen: false };
        node.passes.set(pass, next);
      }
      node = next;
    }
    if (node.seen) return;
    node.seen = true;
    groups.push({ path: path.slice(0, length), passes: passes.slice(0, cycles) });
  };

  for (const { address: { path, passes } } of statements) {
    let inside: Map<string, IAutoMovieStagingStatement> = rootMap;
    let cycles: number = 0;
    for (let depth: number = 1; depth < path.length; ++depth) {
      const node: IAutoMovieStagingStatement | undefined = inside.get(
        path[depth - 1]!,
      );
      if (node === undefined) break;
      if (node.type === "group") {
        record(path, depth, passes, cycles);
        inside = indexList(node.statements);
      } else if (node.type === "cycle") {
        record(path, depth, passes, cycles);
        inside = indexPass(node, passes[cycles++]);
      } else if (node.type === "choice") {
        record(path, depth, passes, cycles);
        const taken: string = path[depth]!;
        // The id of the group that was taken stands between the choice and its statements.
        if (++depth < path.length) record(path, depth, passes, cycles);
        inside = indexList(choiceStatements(node, taken));
      } else break;
    }
  }
  const timings = readGroupTimings(motion, groups);
  const result: IAutoMovieStagedGroup[] = [];
  for (let number: number = 0; number < timings.length; ++number) {
    const interval = timings[number];
    if (interval !== null && interval !== undefined)
      result.push({ statement: groups[number]!, interval });
  }
  return result;
}

interface IHolderTrie {
  readonly path: Map<string, IHolderTrie>;
  readonly passes: Map<number, IHolderTrie>;
  seen: boolean;
}
