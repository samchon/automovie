import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMoviePhysicsWaySearch } from "@automovie/physics";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import { bodyOfLink } from "../frame-owners/bodyOfLink";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { basesAt } from "../root-carrying/basesAt";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { weighUnknowns } from "../target-solving/weighUnknowns";
import type { IDeparting } from "./IDeparting";
import type { IKeptGap } from "./IKeptGap";
import { groupGaps } from "./groupGaps";
import { listDeparting } from "./listDeparting";
import { prepareDeparture } from "./prepareDeparture";
import { prepareSolids } from "./prepareSolids";
import { prepareWayPoses } from "./prepareWayPoses";
import { writeDeparture } from "./writeDeparture";

type IMeasured = AutoMovieKinematicsClearanceMeasuring.IMeasured;

/**
 * Lead the bodies around what they come too near to, as differences from the movement.
 *
 * Each difference is 0 with rate 0 at both ends of its time, so what is asked for there stays. A body
 * gets one way past everything that is near it in one time. Where both bodies of a pair leave their
 * way, each is led away from where the other one was by half of what is missing.
 *
 * Each way is one more key at the deepest second. Of what may leave its way the first that gets past
 * everything does, or else the one after which least is missing. What remains is left to a solve at its
 * worst second, and the report names it.
 *
 * @param gaps The pairs that are known, with what they are asked to keep.
 * @param measured What was read of this very movement.
 */
export function findDepartures(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
  gaps: readonly IKeptGap[],
  measured: readonly IMeasured[],
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]> {
  const { passes, staging, schedule } = timed;
  const { clearance, tolerance } = staging.staging;
  // A pair that keeps its gap already is led nowhere.
  const open: readonly IBreach[] = gaps.flatMap((gap): readonly IBreach[] => {
    const found: readonly number[] = measured.flatMap(({ clearance: one }) =>
      one.answer === "below" && isSamePair(one, gap) && overlapInTime(one.interval, gap.interval)
        ? [one.least ?? one.gap]
        : [],
    );
    return found.length === 0 ? [] : [{ ...gap, least: Math.min(...found) }];
  });
  if (open.length === 0) return { success: true, value: [] };

  const { prepared: { bodies, first, rules } } = prepareSolids(timed);
  const reader = passes.readClearances(
    { staging, schedule, pieces, prepared: { bodies, first, rules } },
    "stages",
  );
  const poses: ReturnType<typeof prepareWayPoses> = prepareWayPoses(timed, pieces, first);
  const findings: IPasses.IFinding[] = [];
  const departures: IAutoMovieResolvedPieces[] = [];
  for (const { body, interval, gaps: own } of groupGaps(open)) {
    const links: readonly number[] = [
      ...new Set(own.flatMap(({ a, b }) => [a, b]).filter((one) => one.body === body).map((
        { link },
      ) => link)),
    ];
    const stages: readonly AutoMoviePhysicsWaySearch.IStage[] = stagesOf(
      body,
      interval,
      own as readonly IBreach[],
    );
    let best: IFound | null = null;
    for (const departing of listDeparting(
      timed,
      pieces,
      body,
      links,
      interval,
    )) {
      const way: AutoMoviePhysicsWaySearch.IWay = search(departing, stages);
      if (way.departures.length === 0) continue;
      if (best === null || missingOf(way) < missingOf(best.way))
        best = { departing, way };
      if (way.left === null) break;
    }
    if (best !== null)
      departures.push(
        ...writeDeparture(
          staging.bodies[body]!.rig,
          best.departing,
          best.way.departures,
        ),
      );
  }
  return answerWith(departures, findings);

  function search(
    departing: IDeparting,
    stages: readonly AutoMoviePhysicsWaySearch.IStage[],
  ): AutoMoviePhysicsWaySearch.IWay {
    const { body, coordinates, interval, root } = departing;
    const told: number = poses.findings.length;
    const { costs } = weighUnknowns({
      staging,
      part: {
        unknowns: [{ body, root, coordinates: Int32Array.from(coordinates) }],
      },
      stated: () => true,
      bases: basesAt(
        staging,
        schedule.seconds,
        (interval.start + interval.end) / 2,
      ),
      ...(timed.weights && { weights: timed.weights }),
    });
    // The costs begin with three shifts and three turns of a root. Its shifts come last here, and no turn is searched.
    const freedoms: readonly AutoMoviePhysicsWaySearch.IFreedom[] = (root ? [...costs.slice(6), ...costs.slice(0, 3)] : [...costs]).map(
      (cost) => ({ cost }),
    );
    const answer: ReturnType<IPasses["findWay"]> = passes.findWay({
      ...prepareDeparture(staging, pieces, departing, first, poses.at),
      bodies,
      seconds: reader.seconds(interval),
      stages,
      freedoms,
      slack: (clearance?.tolerance ?? tolerance.distance) / 2,
    });
    findings.push(
      ...[...findingsOf(answer), ...poses.findings.slice(told)].map((one) => ({ ...one, segments: ["bodies", body] })),
    );
    return answer.value;
  }

  /** The pairs that a way of one body may bring near, each with what it has to keep. */
  function stagesOf(
    body: number,
    interval: IAutoMovieMotionInterval,
    own: readonly IBreach[],
  ): readonly AutoMoviePhysicsWaySearch.IStage[] {
    const moved: ReadonlySet<number> = bodiesOn(body, interval);
    const isPair = (
      { a, b }: Pick<IKeptGap, "a" | "b">,
      one: number,
      other: number,
    ): boolean => {
      const [from, to]: readonly [number, number] = [
        first[a.body]! + a.link,
        first[b.body]! + b.link,
      ];
      return (from === one && to === other) || (from === other && to === one);
    };
    return reader.during(interval).map(({ until, pairs }) => ({
      until,
      pairs: pairs.flatMap(({ away, pair }) => {
        if (
          !away || (!moved.has(bodyOfLink(first, pair.a)) && !moved.has(bodyOfLink(first, pair.b)))
        )
          return [];
        const asked: readonly number[] = own
          .filter((one) => isPair(one, pair.a, pair.b))
          .map(({ gap, least, yields }) => (yields === -1 ? (gap + Math.min(least, gap)) / 2 : gap));
        if (asked.length > 0) return [{ ...pair, gap: Math.max(...asked) }];
        // Nothing leaves its way at an end. So a pair that is too near there would forbid every way of the others.
        const isBlocked: boolean = measured.some(
          ({ clearance: one }) =>
            one.answer === "below" && isPair(one, pair.a, pair.b) &&
            [interval.start, interval.end].some((second) => one.interval.start <= second && second <= one.interval.end),
        );
        return isBlocked ? [] : [pair];
      }),
    }));
  }

  /** A body with all that hangs on it at some time. */
  function bodiesOn(
    body: number,
    time: IAutoMovieMotionInterval,
  ): ReadonlySet<number> {
    const found: Set<number> = new Set([body]);
    // A set is read on while it grows.
    for (const holder of found)
      for (const one of pieces)
        if (
          one.holder !== -1 &&
          overlapInTime(one.interval, time) &&
          staging.statements[one.holder]!.frames.some((
          frame,
        ) => frame.type === "fixed" && frame.body === holder)
        )
          found.add(one.body);
    return found;
  }
}

/** What leaves its way, and how. */
interface IFound {
  readonly departing: IDeparting;
  readonly way: AutoMoviePhysicsWaySearch.IWay;
}

/** Metres that a way still misses most. */
function missingOf({ left }: AutoMoviePhysicsWaySearch.IWay): number {
  return left?.missing ?? 0;
}

/** A known pair with the breach that was read of it. */
interface IBreach extends IKeptGap {
  /** Least distance that was read, metres. */
  readonly least: number;
}

function isSamePair(
  one: Pick<IKeptGap, "a" | "b">,
  other: Pick<IKeptGap, "a" | "b">,
): boolean {
  return one.a.body === other.a.body &&
    one.a.link === other.a.link &&
    one.b.body === other.b.body &&
    one.b.link === other.b.link;
}
