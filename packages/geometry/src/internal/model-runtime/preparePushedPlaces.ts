import { prepareInterpolateCoupling } from "../articulated-rig/prepareInterpolateCoupling";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IStatedPoseCoupling } from "./IStatedPoseCoupling";

/**
 * Prepare where a pushed follower may stand for a place of its leader.
 *
 * `near` is the place where the leader touches it. The follower may stand anywhere from
 * `behind` to `far`. `behind` is `near`, and `far` is where the sum reaches its upper end.
 * Where one of them lies at the outer row of the follower's own table, no place beyond it
 * changes the sum. It is then infinite, as `far` is where the sum has no upper end.
 *
 * @param coupling A coupling with `push`.
 */
export function preparePushedPlaces(
  { ahead, far, moves, rows, ratio }: IStatedPoseCoupling,
): (leader: number) => { readonly behind: number; readonly near: number; readonly far: number } {
  const way: 1 | -1 = ahead === "smaller" ? -1 : 1;
  const touch: (leader: number) => number = prepareLaw(
    ratio === undefined ? { rows: rows! } : { ratio, offset: 0 },
  );
  const most: (leader: number) => number = far ? prepareLaw(far) : () => way * Infinity;
  const [back, front] = moves ? (way > 0 ? moves : [moves[1], moves[0]]) : [undefined, undefined];
  return (leader) => {
    const near: number = touch(leader);
    const end: number = most(leader);
    return {
      behind: standsAt(near, back) ? -way * Infinity : near,
      near,
      far: standsAt(end, front) ? way * Infinity : end,
    };
  };
}

function prepareLaw(law: NonNullable<IStatedPoseCoupling["far"]>): (leader: number) => number {
  if ("rows" in law)
    return prepareInterpolateCoupling(law.rows.map(({ leader }) => leader), law.rows.map(({ follower }) => follower));
  const { ratio, offset } = law;
  return (leader) => leader * ratio + offset;
}

function standsAt(place: number, row: number | undefined): boolean {
  return row !== undefined && Math.abs(place - row) <= weldDistance(Math.max(1, Math.abs(row)));
}
