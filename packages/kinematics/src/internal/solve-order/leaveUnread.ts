import type { AutoMovieKinematicsSolveOrder } from "../../services/AutoMovieKinematicsSolveOrder";

/**
 * The active statements without the goals that nobody reads.
 *
 * A goal that lets a body move of which something is read stays, because its solve also gives what
 * is read of that body.
 */
export function leaveUnread(
  { staging, reads, active, demand }: Pick<AutoMovieKinematicsSolveOrder.IProps, "staging" | "reads" | "active" | "demand">,
): Int32Array {
  if (demand === undefined) return active;
  return active.filter((number: number): boolean => {
    const { statement } = staging.statements[number]!;
    if (statement.type !== "goal" || statement.required === true || !demand.unread.includes(number)) return true;
    const { may } = reads.statements[number]!;
    return may.length === 0 ||
      may.some(({ body }): boolean => demand.unknowns.some(({ unknown }): boolean => unknown.body === body));
  });
}
