import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMoviePhysicsWaySearch } from "@automovie/physics";

import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import { bodyOfLink } from "../frame-owners/bodyOfLink";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { basesAt } from "../root-carrying/basesAt";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { weighUnknowns } from "../target-solving/weighUnknowns";
import type { IBreach } from "./IBreach";
import type { IDeparting } from "./IDeparting";
import type { IKeptGap } from "./IKeptGap";
import { departureStages } from "./departureStages";
import { followDeparture } from "./followDeparture";
import { groupGaps } from "./groupGaps";
import { listDeparting } from "./listDeparting";
import { prepareDeparture } from "./prepareDeparture";
import { prepareSolids } from "./prepareSolids";
import { prepareWayPoses } from "./prepareWayPoses";
import { writeDeparture } from "./writeDeparture";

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
 * @param look The movement with what was read of it.
 * @param open The pairs that are too near in it, with what they are asked to keep.
 */
export function findDepartures(
  timed: ITimed,
  { pieces, measured }: NonNullable<IKeptGap["seen"]>,
  open: readonly IBreach[],
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]> {
  const { passes, staging, schedule } = timed;
  const { clearance, tolerance } = staging.staging;
  const { prepared: { bodies, first, rules } } = prepareSolids(timed);
  const reader = passes.readClearances(
    { staging, schedule, pieces, prepared: { bodies, first, rules } },
    "stages",
  );
  const carried = new Map<number, IAutoMovieResolvedPieces[]>();
  for (const one of pieces)
    if (one.holder !== -1)
      for (const frame of staging.statements[one.holder]!.frames) {
        if (frame.type !== "fixed" || frame.body === one.body) continue;
        const list = carried.get(frame.body);
        if (list) list.push(one);
        else carried.set(frame.body, [one]);
      }
  const asked = new Set<number>();
  const groups = groupGaps(open).map(({ body, interval, gaps }) => {
    const links = new Set<number>();
    for (const { a, b } of gaps)
      for (const one of [a, b]) if (one.body === body) links.add(one.link);
    const options = listDeparting(timed, pieces, body, [...links], interval);
    if (!options.length) return { options, stages: [], seconds: [] };
    const moved = new Set([body]);
    for (const holder of moved)
      for (const one of carried.get(holder) ?? [])
        if (overlapInTime(one.interval, interval)) moved.add(one.body);
    const stages = departureStages(first, measured, reader.during(interval), moved, interval, gaps);
    asked.add(body);
    for (const stage of stages)
      for (const pair of stage.pairs) {
        asked.add(bodyOfLink(first, pair.a));
        asked.add(bodyOfLink(first, pair.b));
      }
    const seconds = new Set(reader.seconds(interval));
    for (const { until } of stages) seconds.add(until);
    return { options, stages, seconds: [...seconds].sort((a, b) => a - b) };
  });
  const poses = prepareWayPoses(timed, pieces, first, {
    bodies: asked,
    seconds: groups.map(({ seconds }) => seconds),
  });
  const findings: IPasses.IFinding[] = [];
  const departures: IAutoMovieResolvedPieces[] = [];
  for (const [index, { options, stages, seconds }] of groups.entries()) {
    let best: IFound | null = null;
    for (const departing of options) {
      const found = search(departing, stages, seconds);
      if (found === null) continue;
      if (best === null || missingOf(found.way) < missingOf(best.way))
        best = found;
      if (found.way.left === null) break;
    }
    poses.finish(index);
    if (best !== null)
      departures.push(
        ...writeDeparture(
          staging.bodies[best.departing.body]!.rig,
          best.departing,
          best.way.departures,
          best.followed,
        ),
      );
  }
  return answerWith(departures, findings);

  function search(
    departing: IDeparting,
    stages: readonly AutoMoviePhysicsWaySearch.IStage[],
    seconds: readonly number[],
  ): IFound | null {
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
    const prepared = prepareDeparture(
      staging,
      pieces,
      departing,
      first,
      poses.at,
    );
    const answer: ReturnType<IPasses["findWay"]> = passes.findWay({
      pose: prepared.pose,
      lean: prepared.lean,
      hold: prepared.hold,
      bodies,
      seconds,
      stages,
      freedoms,
      slack: (clearance?.tolerance ?? tolerance.distance) / 2,
    });
    const way = answer.value;
    const followed = way.departures.length === 0
      ? null
      : followDeparture(
          staging.bodies[body]!.rig,
          departing,
          way.departures,
          prepared.followed,
          tolerance,
        );
    for (const one of [...findingsOf(answer), ...poses.findings.slice(told)])
      findings.push({ ...one, segments: ["bodies", body] });
    return followed === null ? null : { departing, way, followed };
  }
}

/** What leaves its way, and how. */
interface IFound {
  readonly departing: IDeparting;
  readonly way: AutoMoviePhysicsWaySearch.IWay;
  readonly followed: readonly IAutoMovieStagedCurve[];
}

/** Metres that a way still misses most. */
function missingOf({ left }: AutoMoviePhysicsWaySearch.IWay): number {
  return left?.missing ?? 0;
}
