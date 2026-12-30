import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";

/** Groups linked by a chain of holds share a clock, even when the load reverses. */
export function prepareMassConnections(
  groups: readonly AutoMovieKinematicsMassMovement.IGroup[],
  holds: readonly AutoMovieKinematicsMassMovement.IHold[],
): readonly IConnection[] {
  const touching = groups.map((): AutoMovieKinematicsMassMovement.IHold[] => []);
  for (const hold of holds) {
    touching[hold.a]!.push(hold);
    touching[hold.b]!.push(hold);
  }
  const connections: IConnection[] = [];
  for (let group = 0; group < groups.length; ++group) {
    if (connections[group]) continue;
    const members = new Set([group]);
    const times = new Set<number>();
    let latest = 1;
    for (const one of members) {
      for (const { interval: { start, end } } of groups[one]!.phases) {
        latest = Math.max(latest, Math.abs(start), Math.abs(end));
        if (touching[one]!.length) {
          times.add(start);
          times.add(end);
        }
      }
      for (const { a, b, interval } of touching[one]!) {
        members.add(a === one ? b : a);
        if (a !== one) continue;
        times.add(interval.start);
        times.add(interval.end);
      }
    }
    const borders = [...times].sort((a, b) => a - b);
    const ordered = [...members].sort((a, b) => a - b);
    const near = 64 * Number.EPSILON * latest;
    for (const one of ordered)
      connections[one] = { members: ordered, borders, near, holds: touching[one]! };
  }
  return connections;
}

interface IConnection {
  readonly members: readonly number[];
  readonly borders: readonly number[];
  readonly near: number;
  readonly holds: readonly AutoMovieKinematicsMassMovement.IHold[];
}
