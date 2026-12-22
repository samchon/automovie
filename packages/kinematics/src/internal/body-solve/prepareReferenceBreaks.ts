import type { IAutoMoviePerformanceReader as Reader, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import { worldJoints } from "../audit/worldJoints";
import type { IBodyInstant } from "./IBodyInstant";
import { visiblyParted } from "./visiblyParted";

/** Seconds in which no body moves by a visible jump. */
const INSTANT: number = 1e-9;

/** An instant and the world joints of its pose. */
interface IPosed {
  readonly item: IBodyInstant;
  readonly joints: ReadonlyMap<string, Frame>;
}

/**
 * Find the times at which a reference jumps, between the instants already read
 * and between the two limits of one of them.
 *
 * A step between two instants is halved while film would show it as a jump. A
 * motion then steps less. What remains is a jump, and its two sides become the
 * limits of one event.
 *
 * @param instants The instants already read, in order.
 * @param read Read the reference at an instant, null where it has no pose.
 * @returns The instants with those of the jumps, and whether there is a jump.
 */
export function prepareReferenceBreaks(
  instants: readonly IBodyInstant[],
  read: (instant: Reader.IInstant) => Reader.ISubject | null,
): { readonly instants: readonly IBodyInstant[]; readonly broken: boolean } {
  const result: IBodyInstant[] = [];
  let broken: boolean = false;
  let before: IPosed | null = null;
  for (const item of instants) {
    const posed: IPosed = { item, joints: worldJoints(item.subject) };
    const found: IBodyInstant[] = !before ? [] : before.item.time < item.time ? within(before, posed) : [];
    if (before?.item.time === item.time && visiblyParted(before.joints, posed.joints)) broken = true;
    if (found.length) broken = true;
    // A jump at this very instant makes it the right limit of its own time.
    const own: boolean = !item.left && found[found.length - 1]?.time === item.time;
    result.push(...(item.left ? found.filter(({ time }) => time < item.time) : found), own ? { ...item, event: true } : item);
    before = posed;
  }
  return { instants: result, broken };

  function within(first: IPosed, last: IPosed): IBodyInstant[] {
    if (!visiblyParted(first.joints, last.joints)) return [];
    const { item: a } = first, { item: b } = last;
    if (b.time - a.time <= INSTANT) return [{ ...a, time: b.time, event: true, left: true }];
    const time: number = (a.time + b.time) / 2;
    const subject: Reader.ISubject | null = read({ filmSecond: time });
    if (!subject?.bones || !subject.motion) return [];
    const item: IBodyInstant = { time, event: false, left: false, instant: { filmSecond: time }, subject };
    const middle: IPosed = { item, joints: worldJoints(subject) };
    const early: IBodyInstant[] = within(first, middle), late: IBodyInstant[] = within(middle, last);
    return early[early.length - 1]?.time === time ? [...early, { ...item, event: true }, ...late] : [...early, ...late];
  }
}
