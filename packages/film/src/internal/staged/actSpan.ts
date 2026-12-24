import type { IAutoMovieStagedMotion, IAutoMovieStagingAddress } from "@automovie/interface";

import type { IActSpan } from "./IActSpan";
import { samePath } from "./samePath";

/**
 * When a group of statements begins and ends.
 *
 * A group has no events of its own. Its ends are the instants `begin` and `end`
 * that stand directly in it. Where one is missing or was not reached, the first
 * second of a beginning, an instant or an impact below the group counts, and the
 * last second of an end, an instant or an impact.
 *
 * @param open Whether a statement holds until something else stops it. Its end is
 *   that of the scene and says nothing about the group.
 * @returns Null for a group in which nothing happened.
 */
export function actSpan(
  motion: Pick<IAutoMovieStagedMotion, "instants" | "events">,
  group: IAutoMovieStagingAddress,
  open: (statement: IAutoMovieStagingAddress) => boolean,
): IActSpan | null {
  // A group has one pass for each cycle around it. Further ones belong to cycles inside it.
  function below({ path, passes }: IAutoMovieStagingAddress): boolean {
    return path.length > group.path.length && samePath(path.slice(0, group.path.length), group.path) &&
      group.passes.every((pass: number, i: number): boolean => pass === passes[i]);
  }
  function direct(name: "begin" | "end"): number | null {
    return motion.instants.find(({ statement }): boolean => below(statement) &&
      statement.path.length === group.path.length + 1 && statement.passes.length === group.passes.length &&
      statement.path[statement.path.length - 1] === name)?.second ?? null;
  }
  let begin: number | null = direct("begin");
  let end: number | null = direct("end");
  if (begin === null || end === null) {
    const events: IAutoMovieStagedMotion["events"] = motion.events.filter(({ statement }): boolean => below(statement));
    begin ??= events.find(({ kind }): boolean => kind === "begin" || kind === "instant" || kind === "impact")?.second ?? null;
    end ??= events.filter(({ kind, statement }): boolean =>
      kind === "instant" || kind === "impact" || (kind === "end" && !open(statement))).at(-1)?.second ?? null;
  }
  // One known end alone is a moment.
  begin ??= end;
  end ??= begin;
  return begin === null || end === null ? null : { begin, end };
}
