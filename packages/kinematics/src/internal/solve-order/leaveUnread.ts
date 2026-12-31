import type { AutoMovieKinematicsSolveOrder } from "../../services/AutoMovieKinematicsSolveOrder";

/**
 * The active statements without the goals that nobody reads.
 *
 * A goal that lets a body move of which something is read stays, because its solve also gives what
 * is read of that body.
 */
export function leaveUnread(
  { staging, reads, active, demand }: Pick<AutoMovieKinematicsSolveOrder.IProps, "staging" | "reads" | "active" | "demand">,
  tied: ReadonlySet<number>,
): Int32Array {
  if (demand === undefined) return active;
  const unread = new Set(demand.unread);
  const needed = new Set(demand.unknowns.map(({ unknown }) => unknown.body));
  const used = new Set<number>();
  for (const { unknown: { body, coordinates } } of demand.unknowns)
    for (const coordinate of coordinates)
      used.add(reads.roots[body]! + 1 + coordinate);
  return active.filter((number: number): boolean => {
    const { statement } = staging.statements[number]!;
    if (
      statement.type !== "goal" || statement.required === true || !unread.has(number)
    )
      return true;
    const { may, reads: inputs, moves } = reads.statements[number]!;
    // On a fixed root the demand trace already names every ancestor of a
    // requested link. An independent, unread branch cannot move that link.
    if (statement.aim.type === "measure" && statement.aim.measure.type === "coordinate" &&
      inputs.length === 1 && moves.length === 1 && inputs[0] === moves[0] && may.length === 1 &&
      !tied.has(moves[0]!) && !used.has(moves[0]!)) {
      const { body, coordinates } = may[0]!;
      const coordinate = coordinates[0]!;
      const owner = staging.bodies[body]!;
      if (
        (owner.rig.coordinates[coordinate]?.motion === "channel" ||
          (owner.fixed && !may[0]!.root && coordinates.length === 1)) &&
        reads.bodies[body]!.coordinates[coordinate]!.length === 1
      ) return false;
    }
    return may.length === 0 ||
      may.some(({ body }): boolean => needed.has(body));
  });
}
