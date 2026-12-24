import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedGroup,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { addressKey } from "../staging-reading/addressKey";
import { readGroupTiming } from "./readGroupTiming";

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
  const found: Map<string, IAutoMovieStagingAddress> = new Map();
  for (const { address } of statements)
    for (const holder of holdersOf(staging.statements, address)) {
      const key: string = addressKey(holder);
      if (!found.has(key)) found.set(key, holder);
    }
  return Array.from(found.values()).flatMap(
    (statement): readonly IAutoMovieStagedGroup[] => {
      const interval: IAutoMovieMotionInterval | null = readGroupTiming({
        motion,
        group: statement,
        open: [],
      });
      return interval === null ? [] : [{ statement, interval }];
    },
  );
}

/** The groups, cycles and choices around one occurrence, from outside to inside. */
function holdersOf(
  declared: readonly IAutoMovieStagingStatement[],
  { path, passes }: IAutoMovieStagingAddress,
): readonly IAutoMovieStagingAddress[] {
  const holders: IAutoMovieStagingAddress[] = [];
  let inside: readonly IAutoMovieStagingStatement[] = declared;
  let cycles: number = 0;
  for (let depth: number = 1; depth < path.length; ++depth) {
    const node: IAutoMovieStagingStatement | undefined = inside.find(
      ({ id }): boolean => id === path[depth - 1],
    );
    if (node === undefined) break;
    const hold = (length: number): void => {
      holders.push({
        path: path.slice(0, length),
        passes: passes.slice(0, cycles),
      });
    };
    if (node.type === "group") {
      hold(depth);
      inside = node.statements;
    } else if (node.type === "cycle") {
      hold(depth);
      ++cycles;
      inside = node.members.flatMap((member) => member.statements);
    } else if (node.type === "choice") {
      hold(depth);
      const taken: string = path[depth]!;
      // The id of the group that was taken stands between the choice and its statements.
      if (++depth < path.length) hold(depth);
      inside = node.groups.find(({ id }): boolean => id === taken)?.statements ?? [];
    } else break;
  }
  return holders;
}
