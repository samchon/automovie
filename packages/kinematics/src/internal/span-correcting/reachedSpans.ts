import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSet,
} from "@automovie/interface";
import type { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

import { carriedBy } from "../frame-owners/carriedBy";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Tell which bodies, links and solids a group names over a time.
 *
 * What a group carries belongs to it as a whole, and only as long as it is carried. So the time
 * is divided where a relation takes something up or lets it go.
 *
 * @param isPart Whether single links or solids were named, and not whole bodies.
 */
export function reachedSpans(
  timed: Pick<ITimed, "staging" | "holders" | "schedule">,
  { parts, carried }: IAutoMovieResolvedSet,
  isPart: boolean,
  during: IAutoMovieMotionInterval,
): readonly IReachedSpan[] {
  const named: IAutoMovieResolvedSet["parts"] = parts.filter(
    ({ body }) => body >= 0,
  );
  const own: readonly number[] = named.map(({ body }) => body);
  const single: readonly IReached[] = isPart
    ? named.flatMap((part) => reachedOf(timed, part))
    : [];
  const group = (others: readonly number[]): IOn => {
    const on: readonly number[] = [...new Set([...own, ...others])].sort(
      (a, b) => a - b,
    );
    return isPart
      ? {
          on,
          only: [
            ...single,
            ...others.map((body): IReached => ({ body, link: null, solids: null })),
          ],
        }
      : { on };
  };
  if (!carried) return [{ ...group([]), during }];

  const spans: { others: readonly number[]; start: number; end: number }[] = [];
  for (const [phase, { interval }] of timed.schedule.phases.entries()) {
    const start: number = Math.max(during.start, interval.start);
    const end: number = Math.min(during.end, interval.end);
    // A time without length is in the first phase that has its second.
    if (
      during.start < during.end ? start >= end : start > end || spans.length > 0
    )
      continue;
    const others: readonly number[] = carriedBy(timed, own, phase);
    const last = spans.at(-1);
    if (last !== undefined && last.others.join() === others.join())
      last.end = end;
    else spans.push({ others, start, end });
  }
  return spans.map(({ others, start, end }) => ({
    ...group(others),
    during: { start, end },
  }));
}
type IOn = AutoMoviePhysicsInfluencePreparing.ILaw.IOn;

type IReached = AutoMoviePhysicsInfluencePreparing.ILaw.IReached;

/** Some seconds in which a group has the same members. */
interface IReachedSpan extends IOn {
  readonly during: IAutoMovieMotionInterval;
}

/** The links and solids of one part. Solids are numbered over all declared links of their rig. */
function reachedOf(
  { staging }: Pick<ITimed, "staging">,
  { body, links, solids }: IAutoMovieResolvedSet.IPart,
): readonly IReached[] {
  const { rig } = staging.bodies[body]!;
  const reached: IReached[] = Array.from(links, (link) => ({
    body,
    link,
    solids: null,
  }));
  let first: number = 0;
  for (const { id, solids: own } of rig.rig.links) {
    const begin: number = first;
    first += own.length;
    const link: number = rig.links.findIndex((one) => one.id === id);
    const inside: readonly number[] = Array.from(solids).filter(
      (solid) => begin <= solid && solid < begin + own.length,
    );
    if (inside.length > 0 && !links.includes(link))
      reached.push({ body, link, solids: inside.map((
      solid,
    ) => solid - begin) });
  }
  return reached;
}
