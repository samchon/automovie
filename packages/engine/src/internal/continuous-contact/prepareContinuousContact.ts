import type {
  IAutoMovieMotionInterval,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieResolveContactEvents,
  IAutoMovieResolveContactEventsContinuousInvalidTime,
} from "@automovie/interface";

import { AutoMovieEngineMotionBound } from "../../geometry/AutoMovieEngineMotionBound";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import type { AutoMovieEngineCompositionContact } from "../../composition/AutoMovieEngineCompositionContact";

/** Prepare pair orientation, activity and geometry before binding paths. */
export function prepareContinuousContact(
  props: AutoMovieEngineCompositionContact.IContinuousProps,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineCompositionContact.IContinuousBinding>
  | IAutoMovieEngineRefusal<"pair" | "times"> {
  const count: number = props.shapes.length;
  const pairs: IPair[] = [];
  const activity: IActiveWindow[] = [];
  for (const [slot, { a, b, windows }] of props.pairs.entries()) {
    if (!Number.isInteger(a) || a < 0 || a >= count)
      return refuse("pair", `pairs[${slot}].a`, a, "Supply a collider slot.");
    if (!Number.isInteger(b) || b < 0 || b >= count || b === a)
      return refuse(
        "pair",
        `pairs[${slot}].b`,
        b,
        "Supply a distinct collider slot.",
      );
    if (windows.length === 0)
      return refuse(
        "times",
        `pairs[${slot}].windows.length`,
        0,
        "Supply an active window.",
      );

    let previousEnd: number = -Infinity;
    for (const [index, { start, end }] of windows.entries()) {
      if (!Number.isFinite(start) || start < previousEnd)
        return refuse(
          "times",
          `pairs[${slot}].windows[${index}].start`,
          start,
          "Supply a finite start at or after the preceding end.",
        );
      if (!Number.isFinite(end) || end <= start)
        return refuse(
          "times",
          `pairs[${slot}].windows[${index}].end`,
          end,
          "Supply a finite end after the start.",
        );
      activity.push({ start, end, slot });
      previousEnd = end;
    }
    pairs.push({ a, b, slot, low: Math.min(a, b), high: Math.max(a, b) });
  }

  const identities: IPair[] = [...pairs].sort(
    (a: IPair, b: IPair): number => a.low - b.low || a.high - b.high,
  );
  for (let i: number = 1; i < identities.length; ++i) {
    const previous: IPair = identities[i - 1]!;
    const pair: IPair = identities[i]!;
    if (previous.low === pair.low && previous.high === pair.high)
      return refuse(
        "pair",
        `pairs[${pair.slot}]`,
        pair.slot,
        "Declare each unordered collider pair once with all its active windows.",
      );
  }

  // Sort the lower bounds once as in FCL's sweep-and-prune setup. Use active
  // seconds instead of AABB coordinates, and keep caller slots for the result.
  // https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/broadphase/broadphase_SSaP-inl.h#L166
  activity.sort(
    (a: IActiveWindow, b: IActiveWindow): number =>
      a.start - b.start || a.slot - b.slot,
  );
  const fixed: readonly IFixedPair[] = pairs.map(
    ({ a, b }: IPair): IFixedPair => {
      const geometry = AutoMovieEngineMotionBound.timeOfImpact(
        props.shapes[a]!,
        props.shapes[b]!,
      );
      return { a, b, geometry: geometry.success ? geometry.value : undefined };
    },
  );

  return {
    success: true,
    value: {
      preparePaths(
        paths: readonly IAutoMovieResolveContactEvents.IContinuousPath[],
      ):
        | IAutoMovieMotionPreparationSuccess<IAutoMovieResolveContactEvents.IContinuousRead>
        | IAutoMovieEngineRefusal<"count" | "path"> {
        if (paths.length !== count)
          return {
            success: false,
            type: "count",
            axis: "paths.length",
            value: paths.length,
            feasible: {
              type: "range",
              minimum: count,
              maximum: count,
              unit: "slots",
            },
            fix: "Supply one path for every collider slot.",
          };
        const bound: (
          | AutoMovieEngineMotionBound.IImpact
          | "coverage"
          | "pair"
        )[] = [];
        for (const [slot, { a, b, geometry }] of fixed.entries()) {
          if (geometry === undefined) {
            bound.push("pair");
            continue;
          }
          const prepared = geometry.preparePaths(paths[a]!, paths[b]!);
          if (!prepared.success && prepared.type === "path")
            return {
              ...prepared,
              type: "path",
              axis: `pairs[${slot}].${prepared.axis}`,
            };
          bound.push(prepared.success ? prepared.value : "coverage");
        }
        return {
          success: true,
          value: {
            first(
              interval: IAutoMovieMotionInterval,
              maximumBracket?: number,
            ): ReturnType<
              IAutoMovieResolveContactEvents.IContinuousRead["first"]
            > {
              if (
                !Number.isFinite(interval.start) ||
                !Number.isFinite(interval.end) ||
                interval.end < interval.start
              )
                return invalidTime({
                  start: interval.start,
                  end: interval.end,
                });
              if (
                maximumBracket !== undefined &&
                !(Number.isFinite(maximumBracket) && maximumBracket > 0)
              )
                return {
                  ...invalidTime(maximumBracket),
                  axis: "maximumBracket",
                  fix: "Supply a positive finite width in seconds.",
                };
              if (interval.start === interval.end)
                return { success: true, type: "clear" };
              return readPairs(
                activity,
                bound,
                interval.start,
                interval.end,
                false,
                maximumBracket,
              );
            },
            terminal(
              time: number,
            ): ReturnType<
              IAutoMovieResolveContactEvents.IContinuousRead["terminal"]
            > {
              if (!Number.isFinite(time)) return invalidTime(time);
              return readPairs(activity, bound, time, time, true);
            },
          },
        };
      },
    },
  };
}

interface IPair {
  readonly a: number;
  readonly b: number;
  readonly slot: number;
  readonly low: number;
  readonly high: number;
}

interface IFixedPair {
  readonly a: number;
  readonly b: number;
  readonly geometry: AutoMovieEngineMotionBound.IImpactBinding | undefined;
}

interface IActiveWindow extends IAutoMovieMotionInterval {
  readonly slot: number;
}

/** Reduce the earliest nonclear result per pair to one batch decision. */
function readPairs(
  activity: readonly IActiveWindow[],
  pairs: readonly (AutoMovieEngineMotionBound.IImpact | "coverage" | "pair")[],
  start: number,
  end: number,
  terminal: boolean,
  maximumBracket?: number,
):
  | IAutoMovieResolveContactEvents.IContinuousResult
  | IAutoMovieResolveContactEventsContinuousInvalidTime {
  const hits: IAutoMovieResolveContactEvents.IContinuousHit[] = [];
  const issues: IAutoMovieResolveContactEvents.IContinuousIssue[] = [];
  const finished: boolean[] = [];
  // Use a proved upper time to prune strictly later starts. Bullet's closest
  // convex callback uses the hit fraction. An enclosure and possible ties
  // require keeping equality here.
  // https://github.com/bulletphysics/bullet3/blob/d3afe76132fc76b0f9b2359cbaef47a3766e7fbb/src/BulletCollision/CollisionDispatch/btCollisionWorld.h#L331
  let deadline: number = Infinity;
  for (const active of activity) {
    if (active.start >= end || active.start > deadline) break;
    const slot: number = active.slot;
    if (finished[slot] || (terminal ? active.end < start : active.end <= start))
      continue;

    const window: IAutoMovieMotionInterval = terminal
      ? { start, end }
      : {
          start: Math.max(start, active.start),
          end: Math.min(end, active.end),
        };
    const impact: (typeof pairs)[number] = pairs[slot]!;
    if (typeof impact === "string") {
      issues.push({ pair: slot, window, reason: impact });
      finished[slot] = true;
      continue;
    }
    const result:
      | IAutoMovieResolveContactEvents.IContinuousResult
      | IAutoMovieResolveContactEventsContinuousInvalidTime = terminal
        ? impact.terminal(start)
        : impact.first(window, maximumBracket);
    if (result.type === "clear") continue;
    if (result.type === "times") return result;
    finished[slot] = true;
    if (result.type === "hits")
      for (const hit of result.hits) {
        deadline = Math.min(deadline, hit.bracket.end);
        hits.push({ ...hit, pair: slot });
      }
    else
      for (const issue of result.issues) issues.push({ ...issue, pair: slot });
  }

  const earliest: IAutoMovieResolveContactEvents.IContinuousHit[] = hits.filter(
    (hit: IAutoMovieResolveContactEvents.IContinuousHit): boolean =>
      hit.bracket.start <= deadline,
  );
  const pending: IAutoMovieResolveContactEvents.IContinuousIssue[] =
    issues.filter(
      (issue: IAutoMovieResolveContactEvents.IContinuousIssue): boolean =>
        issue.window.start <= deadline,
    );
  if (
    earliest.length > 1 &&
    earliest.some(
      (hit: IAutoMovieResolveContactEvents.IContinuousHit): boolean =>
        hit.bracket.start !== deadline || hit.bracket.end !== deadline,
    )
  )
    for (const hit of earliest)
      pending.push({ pair: hit.pair, window: hit.bracket, reason: "ordering" });
  if (pending.length !== 0) {
    pending.sort(
      (
        a: IAutoMovieResolveContactEvents.IContinuousIssue,
        b: IAutoMovieResolveContactEvents.IContinuousIssue,
      ): number => a.window.start - b.window.start || a.pair - b.pair,
    );
    return { success: false, type: "unresolved", issues: pending };
  }
  if (earliest.length === 0) return { success: true, type: "clear" };
  earliest.sort(
    (
      a: IAutoMovieResolveContactEvents.IContinuousHit,
      b: IAutoMovieResolveContactEvents.IContinuousHit,
    ): number => a.pair - b.pair,
  );
  return {
    success: true,
    type: "hits",
    time: earliest[0]!.time,
    hits: earliest,
  };
}

/** Locate a fixed input that cannot be used to prepare a query. */
function refuse<Kind extends "pair" | "times">(
  type: Kind,
  axis: string,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<Kind> {
  return { success: false, type, axis, value, feasible: null, fix };
}

/** Locate a query with nonfinite or reversed seconds. */
function invalidTime(
  value: IAutoMovieMotionInterval | number,
): IAutoMovieResolveContactEventsContinuousInvalidTime {
  return {
    success: false,
    type: "times",
    axis: "time",
    value,
    feasible: null,
    fix: "Supply finite seconds in ascending order.",
  };
}
