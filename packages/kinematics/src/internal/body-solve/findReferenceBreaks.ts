import type { IAutoMoviePerformanceReader as Reader, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import { worldJoints } from "../audit/worldJoints";
import type { IBodyInstant } from "./IBodyInstant";
import { poseParting } from "./poseParting";

/** Seconds in which no body moves by a visible jump. */
const INSTANT: number = 1e-9;

/** A time at which a reference jumps, and the last second at which it is as before. */
interface IBreak {
  readonly time: number;
  readonly before: number;
}

/**
 * Find the times at which a reference jumps, between the instants already read
 * and between the two limits of one of them.
 *
 * A step between two instants is halved while film would show it as a jump, and
 * the half that steps more is kept. A motion then steps less. What remains is a
 * jump. A jump behind a greater one of the same span is not looked for.
 *
 * @param instants The instants already read, in order.
 * @param read Read the reference at an instant, null where it has no pose.
 * @returns The jumps between the instants, and the times whose own two limits part.
 */
export function findReferenceBreaks(
  instants: readonly IBodyInstant[],
  read: (instant: Reader.IInstant) => Reader.ISubject | null,
): { readonly breaks: readonly IBreak[]; readonly parted: readonly number[] } {
  const breaks: IBreak[] = [];
  const parted: number[] = [];
  let last: { readonly time: number; readonly joints: ReadonlyMap<string, Frame> } | null = null;
  for (const { time, subject } of instants) {
    const next = { time, joints: worldJoints(subject) };
    if (last?.time === time && poseParting(last.joints, next.joints) > 1) parted.push(time);
    else if (last && last.time < time) {
      let from = last, to = next;
      while (to.time - from.time > INSTANT && poseParting(from.joints, to.joints) > 1) {
        const middle: number = (from.time + to.time) / 2;
        const between: Reader.ISubject | null = read({ filmSecond: middle });
        if (!between?.bones || !between.motion) break;
        const half = { time: middle, joints: worldJoints(between) };
        if (poseParting(from.joints, half.joints) >= poseParting(half.joints, to.joints)) to = half;
        else from = half;
      }
      if (to.time - from.time <= INSTANT && poseParting(from.joints, to.joints) > 1)
        breaks.push({ time: to.time, before: from.time });
    }
    last = next;
  }
  return { breaks, parted };
}
