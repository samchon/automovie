import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Ease,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieMotionInterval, IAutoMovieVector3 } from "@automovie/interface";

import type { IBearing } from "./IBearing";
import type { IStanceLive } from "./IStanceLive";
import type { ITrunkHold } from "./ITrunkHold";

/** One hold with the seconds at which it has taken the root over and at which it starts to give it up. */
interface ILead {
  hold: ITrunkHold;
  taken: number;
  given: number;
}

/**
 * Lead the root by the parts of the trunk that bear.
 *
 * Each part wants the root where it itself stays in place, and the root goes to
 * their mean. A part that comes on while another one bears takes its share over
 * the first half of its time, and one that leaves another behind gives it up over
 * the last half, so the root never jumps.
 *
 * @returns The intervals in which a trunk bears, and the root's position in them.
 */
export function prepareTrunkWay(trunk: readonly ITrunkHold[]): {
  spans: readonly IAutoMovieMotionInterval[];
  knots: readonly number[];
  read: (live: Pick<IStanceLive, "second" | "left" | "posture" | "bones">) => IAutoMovieVector3;
} {
  function across(item: IBearing, second: number): boolean {
    return trunk.some(({ item: other }: ITrunkHold): boolean => other !== item && other.start < second && second < other.end);
  }
  const leads: readonly ILead[] = trunk.map((hold: ITrunkHold): ILead => {
    const { start, end }: IBearing = hold.item;
    const middle: number = (start + end) / 2;
    return { hold, taken: across(hold.item, start) ? middle : start, given: across(hold.item, end) ? middle : end };
  });
  const spans: { start: number; end: number }[] = [];
  for (const { item: { start, end } } of trunk) {
    const last: { start: number; end: number } | undefined = spans.at(-1);
    if (last && start <= last.end) last.end = Math.max(last.end, end);
    else spans.push({ start, end });
  }
  function shareOf({ hold: { item: { start, end } }, taken, given }: ILead, second: number): number {
    return second < taken ? Ease.smootherstep((second - start) / (taken - start))
      : second > given ? Ease.smootherstep((end - second) / (end - given)) : 1;
  }
  function read(
    { second, left, posture, bones }: Pick<IStanceLive, "second" | "left" | "posture" | "bones">,
  ): IAutoMovieVector3 {
    let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let weight: number = 0;
    const holding: readonly ILead[] = leads.filter(({ hold: { item } }: ILead): boolean => item.start <= second && second <= item.end);
    // At a change the parts that go on, or come on the asked side, lead alone.
    const inside: readonly ILead[] = holding.filter(({ hold: { item } }: ILead): boolean => left ? item.start < second : second < item.end);
    for (const lead of inside.length ? inside : holding) {
      const { hold }: ILead = lead;
      const share: number = shareOf(lead, second);
      const point: IAutoMovieVector3 = Q.rotateVector(posture.rotation, hold.read(bones).position);
      sum = V.addScaled(sum, V.subtract(hold.place(second, left), point), share);
      weight += share;
    }
    return V.scale(sum, 1 / weight);
  }
  return { spans, read, knots: leads.flatMap(({ taken, given }: ILead): number[] => [taken, given]) };
}
