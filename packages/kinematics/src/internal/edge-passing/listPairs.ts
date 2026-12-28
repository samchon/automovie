import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { ITimed } from "../leg-solving/ITimed";
import { decidingSeconds } from "../schedule-setting/decidingSeconds";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import type { IKeptGap } from "./IKeptGap";

/**
 * Add the pairs that a look has found too near to those that are known.
 *
 * The side that the statement names leaves its way. Where it names none, the body of this step does,
 * and of two bodies of this step the one that the staging names last. What an earlier step has finished
 * stays, whatever a statement says, because others stand on it.
 *
 * A pair has the time between the last thing that decides its joints before the breach and the first
 * one behind it. So a way around begins and ends at poses that something asks for, and none of them
 * moves. Where the breach is worst at such a second no way leads around it, and a solve has to answer.
 *
 * One that is found again on its way asks for what was missing beside its gap, because a way keeps the
 * gap at the poses that were read and not between them. It does so a counted number of times.
 *
 * @param isLed Whether the known pairs were led around each other in the movement that was read. A pair that is
 *   new there was brought near by a correction, so its way begins at that movement.
 */
export function listPairs(
  timed: ITimed,
  known: readonly IKeptGap[],
  look: AutoMovieKinematicsClearanceMeasuring.ILast,
  isLed: boolean,
): IListed {
  const { moving, measured } = look;
  const { staging } = timed;
  const { clearance, tolerance } = staging.staging;
  const slack: number = (clearance?.tolerance ?? tolerance.distance) / 2;
  const gaps: IKeptGap[] = [...known];
  let grown: boolean = false;
  for (const { away, yields: side, clearance: found } of measured) {
    if (
      !away ||
      found.answer !== "below" ||
      found.worst === null ||
      found.least === null
    )
      continue;
    const { a, b, statement, gap, least, worst } = found;
    const stretchOf = (body: number): IAutoMovieMotionInterval | null => {
      const { fixed, rig } = staging.bodies[body]!;
      if (fixed && rig.coordinates.length === 0) return null;
      return moving.find((
        one: AutoMovieKinematicsClearanceMeasuring.ISpan,
      ): boolean => one.body === body && one.interval.start <= worst && worst <= one.interval.end)?.interval ??
        null;
    };
    const movers: readonly number[] = [...new Set([a.body, b.body])].filter(
      (body) => body >= 0 && stretchOf(body) !== null,
    );
    if (movers.length === 0) continue;
    const stated: number | null = side === "a"
      ? a.body
      : side === "b"
        ? b.body
        : null;
    const yields: number =
      side === "both" && movers.length > 1
        ? -1
        : stated !== null && movers.includes(stated)
          ? stated
          : Math.max(...movers);
    const yielding: readonly number[] = yields === -1 ? movers : [yields];
    const seconds: readonly number[] = decidingSeconds(
      timed,
      [a, b].filter(({ body }) => yielding.includes(body)).map(jointsTo),
    );
    const within: readonly IAutoMovieMotionInterval[] = yielding.map(
      (body) => stretchOf(body)!,
    );
    const interval: IAutoMovieMotionInterval = {
      start: Math.max(
        ...within.map(({ start }) => start),
        ...seconds.filter((second) => second < worst),
      ),
      end: Math.min(
        ...within.map(({ end }) => end),
        ...seconds.filter((second) => second > worst),
      ),
    };
    if (
      seconds.includes(worst) ||
      interval.start >= worst ||
      interval.end <= worst
    )
      continue;

    const at: number = gaps.findIndex(
      (one) => isSameLink(one.a, a) && isSameLink(one.b, b) && one.statement === statement && one.yields === yields && overlapInTime(one.interval, interval),
    );
    const before: IKeptGap | undefined = gaps[at];
    if (before === undefined)
      gaps.push({ a, b, statement, interval, gap, found: 1, yields, ...(isLed && { seen: look }) });
    else if (isLed && before.found < MOST)
      gaps[at] =
        { ...before, gap: before.gap + Math.max(gap - least, 0) + slack, found: before.found + 1 };
    else continue;
    grown = true;
  }
  return { gaps, grown };

  /** The joints that move a link, or the root where none does. */
  function jointsTo(
    { body, link }: IKeptGap["a"],
  ): IAutoMovieResolvedPart.IUnknown {
    const { rig } = staging.bodies[body]!;
    const coordinates: Int32Array = Int32Array.from(
      [...rig.coordinates.keys()].filter((coordinate) => {
        const { link: moved } = rig.coordinates[coordinate]!;
        return moved > 0 && moved <= link && link <= rig.links[moved]!.last;
      }),
    );
    return { body, root: coordinates.length === 0, coordinates };
  }
}

/**
 * Iteration cap on clearance-enlargement rounds per overlapping link pair within one step
 * (dimensionless count, valid across all rig scales).
 *
 * Round 1 plans a waypoint at the declared clearance margin; rounds 2 and 3 add any residual
 * spline-sag shortfall plus half the clearance tolerance. Capping at 3 guarantees termination
 * on geometrically pinched pairs; any remaining breach after round 3 is kept and reported as
 * a clearance finding.
 */
const MOST: number = 3;

/** The pairs of a step that keep a gap, and whether a look has added to them. */
interface IListed {
  readonly gaps: readonly IKeptGap[];
  readonly grown: boolean;
}

function isSameLink(one: IKeptGap["a"], other: IKeptGap["a"]): boolean {
  return one.body === other.body && one.link === other.link;
}
