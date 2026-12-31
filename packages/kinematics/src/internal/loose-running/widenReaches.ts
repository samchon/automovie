import type { IAutoMovieMotionInterval } from "@automovie/interface";
import type { AutoMoviePhysicsLooseGrouping } from "@automovie/physics";

import { overhang } from "./overhang";

type IBoxes = AutoMoviePhysicsLooseGrouping.IBoxes;
type IMember = AutoMoviePhysicsLooseGrouping.IMember;

/**
 * Let the reach of each member hold what finished movements have shown of it.
 *
 * A stated reach is an estimate, because the load that draws matter out and a hold that lets go are known only
 * from the run. The grouping keeps a member within its reach of a hold that lasts for all of its life. So for each of
 * these holds the reach grows by as much as the member stood out of its holder. Then the room that any
 * chain of holds gives to it contains the places where it was.
 *
 * @param members The members with their estimated reaches.
 * @param joins What holds them.
 * @param boxOf Where a member was, by its number, or `undefined` when no movement tells it.
 */
export function widenReaches(
  members: readonly IMember[],
  joins: readonly AutoMoviePhysicsLooseGrouping.IJoin[],
  boxOf: (member: number) => IBoxes | undefined,
): readonly IMember[] {
  const boxes: readonly (IBoxes | undefined)[] = members.map((_, member) => boxOf(member));
  const reaches: number[] = members.map(({ reach }) => reach);
  const grow = (member: number, holder: IBoxes | undefined): void => {
    const own: IBoxes | undefined = boxes[member];
    if (own === undefined || holder === undefined) return;
    reaches[member] = Math.max(reaches[member]!, overhang(own, holder, members[member]!.during));
  };
  /** Whether a time covers the whole life of a member. */
  const lasts = (member: number, { start, end }: IAutoMovieMotionInterval): boolean =>
    start <= members[member]!.during.start && members[member]!.during.end <= end;
  for (const { member, to, during } of joins) {
    if (to.type === "leader") {
      if (lasts(member, during)) grow(member, to.place);
      continue;
    }
    if (lasts(member, during) && lasts(member, members[to.member]!.during)) grow(member, boxes[to.member]);
    if (lasts(to.member, during) && lasts(to.member, members[member]!.during)) grow(to.member, boxes[member]);
  }
  return members.map((one, member) =>
    (reaches[member] === one.reach ? one : { ...one, reach: reaches[member]! }));
}
