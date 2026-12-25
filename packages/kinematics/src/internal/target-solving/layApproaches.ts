import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { rollingEnds } from "../contact-resting/rollingEnds";
import { overwriteCurve } from "../curve-writing/overwriteCurve";
import { standCurve } from "../curve-writing/standCurve";
import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import type { IAddedLayer } from "../frame-adding/IAddedLayer";
import { lessAdded } from "../frame-adding/lessAdded";
import { sumAdded } from "../frame-adding/sumAdded";
import { placeStarts } from "../frame-moving/placeStarts";
import { readPose } from "../frame-moving/readPose";
import { layKeys } from "../joint-keeping/layKeys";
import { layRates } from "../joint-keeping/layRates";
import { statedBy } from "../joint-keeping/statedBy";
import { stopBehind } from "../joint-keeping/stopBehind";
import { takeOver } from "../joint-keeping/takeOver";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { holdFindings } from "../leg-solving/holdFindings";
import { playMovement } from "../leg-solving/playMovement";
import { cutPieces } from "../piece-joining/cutPieces";
import { basesAt } from "../root-carrying/basesAt";
import { rampAt } from "../root-carrying/rampAt";
import { rootSections } from "../root-carrying/rootSections";
import { statementInterval } from "../schedule-setting/statementInterval";
import { nameSecond } from "../staging-opening/nameSecond";
import type { IApproachPlan } from "./IApproachPlan";
import type { IPassedPose } from "./IPassedPose";
import type { IPosedTarget } from "./IPosedTarget";

/** The movement with the ways between its targets. */
interface ILaid {
  readonly movement: IMovement;

  /** Coordinates that go further than they were asked. */
  readonly beyond: readonly AutoMovieKinematicsStagingReporting.IAssumed[];
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Lay the way of each freedom through the poses of its targets.
 *
 * Freedoms of one body that meet the same targets from the same second on are laid by one
 * call, or by the pace of the keys that lead them there. The curves are written into what
 * the bases state, so nobody later has to know which of both a curve is from. A freedom
 * without a further target stays where its last one has left it. One that runs at a rate behind
 * its way does so from where that has led it.
 *
 * A way goes to its pose without what is added there, so both together meet it. An addition that
 * trails or measures the movement below is another one when its leader has got a way. Then the ways
 * are laid again to the poses without the new ones. In a row of trailing coordinates each laying
 * settles one more, so there is one for each such addition at most, and none for any other.
 *
 * @param start The movement without the ways of these targets, with the additions that were laid
 *   last.
 * @param targets In order of time, with the poses that are played.
 * @param passed The poses on the ways to targets whose approach asks for a straighter one, in order of time.
 */
export function layApproaches(
  timed: ITimed,
  start: IMovement,
  targets: readonly IPosedTarget[],
  plans: readonly IApproachPlan[],
  passed: readonly IPassedPose[] = [],
): IAutoMovieStagingResult<ILaid> {
  const most: number = start.added.statements.filter(readsBelow).length;
  let { added } = start;
  let led: readonly IPosedTarget[] = lessAll(added, targets);
  let drawn: readonly IPassedPose[] = lessPassed(added, passed);
  for (let laying: number = 0;; ++laying) {
    // What an earlier laying tells speaks of ways that nobody sees.
    const held: ReturnType<typeof holdFindings> = holdFindings(timed);
    const laid: IAutoMovieStagingResult<ILaid> = layOnce(
      held.timed,
      { ...start, added },
      led,
      plans,
      drawn,
      laying === 0 ? "" : `/${laying}`,
    );
    if (!laid.success) return laid;
    ({ added } = laid.value.movement);
    const next: readonly IPosedTarget[] = lessAll(added, targets);
    const between: readonly IPassedPose[] = lessPassed(added, passed);
    const isSame: boolean =
      next.every(({ knot }, index) => isSamePose(knot.pose, led[index]!.knot.pose)) &&
      between.every(({ pose }, index) => isSamePose(pose, drawn[index]!.pose));
    if (laying >= most || isSame) {
      held.release();
      return laid;
    }
    led = next;
    drawn = between;
  }
}

/** The targets as the ways have to meet them. */
function lessAll(
  added: IAddedLayer,
  targets: readonly IPosedTarget[],
): readonly IPosedTarget[] {
  return targets.map((target): IPosedTarget => {
    const pose: IAutoMovieResolvedPose = lessAdded(
      added,
      target.knot.pose,
      target.second,
    );
    return pose === target.knot.pose
      ? target
      : { ...target, knot: { ...target.knot, pose } };
  });
}

/** The poses on the ways as these have to pass them. */
function lessPassed(
  added: IAddedLayer,
  passed: readonly IPassedPose[],
): readonly IPassedPose[] {
  return passed.map(
    (one): IPassedPose => ({
      ...one,
      pose: lessAdded(added, one.pose, one.second),
    }),
  );
}

/** Whether what an addition adds follows from the movement below it. */
function readsBelow({ statement }: IAutoMovieResolvedStatement): boolean {
  if (statement.type !== "addition") return false;
  const { law, follows } = statement;
  return follows !== undefined ||
    law.type === "lag" ||
    (law.type === "decay" &&
    law.start === "motion");
}

function isSamePose(
  a: IAutoMovieResolvedPose,
  b: IAutoMovieResolvedPose,
): boolean {
  return a.bodies.every((one, index) => {
    const other: IAutoMovieResolvedPose.IBody = b.bodies[index]!;
    return (
      one.values.every((value, coordinate) => value === other.values[coordinate]) &&
      (one.rates === null || one.rates.every((rate, coordinate) => rate === other.rates?.[coordinate]))
    );
  });
}

/**
 * Lay the ways of all plans once.
 *
 * @param targets In order of time, with the poses that the ways themselves meet.
 * @param passed The poses to which they are drawn between their targets.
 * @param part What the names of the answers end with.
 */
function layOnce(
  timed: ITimed,
  start: IMovement,
  targets: readonly IPosedTarget[],
  plans: readonly IApproachPlan[],
  passed: readonly IPassedPose[],
  part: string,
): IAutoMovieStagingResult<ILaid> {
  const { passes, staging, schedule } = timed;
  const { tolerance } = staging.staging;
  const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts({
    passes,
    staging,
  });
  if (!starts.success) return starts;
  const stated: IAutoMovieResolvedPieces[] = [...start.stated];
  const led: IMovement.ILed[] = [...start.led];
  const taken: IMovement.ITaken[] = [...start.taken];
  const beyond: AutoMovieKinematicsStagingReporting.IAssumed[] = [];
  const sections: ReturnType<typeof rootSections> = rootSections(timed, true);
  /** The second at which a later leg begins, or negative infinity. */
  const resumed: number = timed.begin === 0
    ? -Infinity
    : schedule.seconds[timed.begin]!;
  // The way of a root sets off there from the place that is played, so nothing that was corrected lies on it.
  const corrections: readonly IAutoMovieResolvedPieces[] = start.corrections.flatMap((
    one,
  ) => {
    const { start: from, end } = one.interval;
    const isOver: boolean = one.place !== null && resumed < end && plans.some((
      plan,
    ) => plan.freedom === "root" && plan.body === one.body && plan.start === resumed);
    if (!isOver) return [one];
    return from < resumed ? [cutPieces(one, { start: from, end: resumed })] : [];
  });

  // Pre-index plan starts by `(body, freedom)` and rolling ends once per freedom to avoid O(P^2) scans.
  const startsByFreedom: Map<string, number[]> = new Map();
  for (let i: number = 0; i < plans.length; ++i) {
    const plan: IApproachPlan = plans[i]!;
    const key: string = `${plan.body}/${plan.freedom}`;
    let list: number[] | undefined = startsByFreedom.get(key);
    if (list === undefined) {
      list = [];
      startsByFreedom.set(key, list);
    }
    list.push(plan.start);
  }
  const rollingCache: Map<string, readonly number[]> = new Map();
  const rollingOf = (body: number, freedom: "root" | number): readonly number[] => {
    const key: string = `${body}/${freedom}`;
    let cached: readonly number[] | undefined = rollingCache.get(key);
    if (cached === undefined) {
      cached = rollingEnds(timed, body, freedom);
      rollingCache.set(key, cached);
    }
    return cached;
  };
  const grouped: readonly (readonly IApproachPlan[])[] = [
    ...groupPlans(plans, passed),
  ].sort((a, b) => {
    const dt: number = a[0]!.start - b[0]!.start;
    if (dt !== 0) return dt;
    const aHasRoot: number = a.some(({ freedom }) => freedom === "root") ? 1 : 0;
    const bHasRoot: number = b.some(({ freedom }) => freedom === "root") ? 1 : 0;
    return aHasRoot - bHasRoot;
  });
  let referencePieces: readonly IAutoMovieResolvedPieces[] = start.pieces;
  const layGroup = (group: readonly IApproachPlan[]): IAutoMovieStagingResult<null> => {
    const first: IApproachPlan = group[0]!;
    const { body, start: begin, stands, paced, meets } = first;
    const { from, to, rig } = staging.bodies[body]!;
    const life: IAutoMovieMotionInterval = {
      start: schedule.seconds[from]!,
      end: schedule.seconds[to]!,
    };
    const root: IApproachPlan | undefined = group.find(
      ({ freedom }) => freedom === "root",
    );
    const coordinates: readonly number[] = group.flatMap(
      ({ freedom }) => (freedom === "root" ? [] : [freedom]),
    );
    const state: IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody> = stateAt(
      body,
      begin,
      stands,
      life,
    );
    if (!state.success) return state;
    const now: IAutoMovieResolvedPose.IBody = state.value;

    let laid: IAutoMovieResolvedPieces | null = null;
    if (paced !== null && meets.length > 0) {
      const answer: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = layKeys(
        timed,
        {
          statement: paced.statement,
          coordinates,
          now,
          added: start.added,
          start: begin,
          until: Math.max(...group.map(({ until }) => until)),
          targets: meets.map(({ target }) => targets[target]!),
          part,
        },
      );
      if (!answer.success) return answer;
      laid = answer.value;
    } else if (meets.length > 0) {
      // All lists of a group meet the same targets, and that of the root leads the rest.
      const leading: IApproachPlan = root ?? first;
      const stops: Map<number, number | null> = new Map();
      for (const { freedom, meets: own } of group) {
        if (freedom === "root") continue;
        const { target, time } = own.at(-1)!;
        const { second } = targets[target]!;
        const valueAt = (number: number): IAutoMovieResolvedPose.IBody => targets[number]!.knot.pose.bodies.find(
          (one) => one.body === body,
        )!;
        const there: IAutoMovieResolvedPose.IBody = valueAt(target);
        const before: IApproachPlan.IMeet | undefined = own.at(-2);
        const from: number = (before === undefined
          ? now
          : valueAt(before.target)).values[freedom]!;
        const value: number = there.values[freedom]!;
        const stop: IAutoMovieStagingResult<number | null> = stopBehind(passes, {
          time,
          second,
          way: value - from,
          rate: there.rates?.[freedom] ?? null,
          // The range counts for what is played, with the additions.
          value: value + (sumAdded(start.added, body, second, "left")?.values[freedom] ?? 0),
          least: rig.coordinates[freedom]!.least,
          most: rig.coordinates[freedom]!.most,
        });
        if (!stop.success) return stop;
        stops.set(freedom, stop.value);
      }
      const answer: ReturnType<typeof passes.layApproach> = passes.layApproach(
        `${staging.staging.id}/${staging.bodies[body]!.id}/${nameSecond(timed, begin)}/${coordinates[0] ?? "root"}${part}`,
        {
          from: { bodies: [now] },
          over: null,
          start: begin,
          targets: leading.meets.map((
            { target, statement, time },
            k,
            all,
          ): AutoMovieKinematicsApproachLaying.ITarget => ({
            second: targets[target]!.second,
            pose: { bodies: targets[target]!.knot.pose.bodies.filter((one) => one.body === body) },
            // One that lies before this way belongs to another body, which sets off earlier for the same target.
            through: passed
              .filter((one) => one.target === target && one.statement === statement && one.second > (k === 0 ? begin : targets[all[k - 1]!.target]!.second))
              .map(({ second, pose }) => ({ second, pose: { bodies: pose.bodies.filter((
                one,
              ) => one.body === body) } })),
            time,
            own: group.flatMap(({ freedom, meets: own }) =>
              freedom === "root"
                ? []
                : [{ body, coordinate: freedom, ...own[k]!.time, stop: k === all.length - 1 ? stops.get(freedom)! : null }],
            ),
            beside: group.flatMap(({ freedom, meets: own }) =>
              freedom === "root" ? [] : own[k]!.beside.map((one) => ({ body, coordinate: freedom, ...one })),
            ),
          })),
          unknowns: [
            {
              body,
              root: root !== undefined,
              coordinates: Int32Array.from(coordinates),
              tolerances: Float64Array.from(coordinates, (coordinate) =>
                AutoMovieKinematicsCoordinateTolerance.read({ rig, coordinate, tolerance }),
              ),
            },
          ],
          tolerance,
        },
      );
      for (const finding of findingsOf(answer)) {
        const [list, target] = finding.segments;
        const met: IApproachPlan.IMeet | undefined = list === "targets"
          ? leading.meets[Number(target)]
          : undefined;
        passes.tell(
          met === undefined
            ? { ...finding, segments: ["bodies", body] }
            : placeFinding(staging, met.statement, { ...finding, segments: [] }),
        );
      }
      // Where nothing could be laid the body keeps what it has.
      laid = answer.value.pieces[0] ?? null;
      for (const one of answer.value.beyond) {
        const freedom: "root" | number = typeof one.coordinate === "number"
          ? one.coordinate
          : "root";
        const own: IApproachPlan = group.find(
          (plan) => plan.freedom === freedom,
        )!;
        const named = freedom === "root" ? null : rig.coordinates[freedom]!;
        beyond.push({
          statement: own.meets[Math.max(0, one.target)]!.statement,
          what: {
            type: "beyond",
            body: staging.bodies[body]!.id,
            coordinate: named === null
              ? null
              : {
                  of: named.of,
                  ...(named.axis === null ? {} : { axis: named.axis }),
                },
            most: {
              value: one.amount,
              unit: named?.unit ?? (one.coordinate === "place" ? "m" : "deg"),
            },
            second: one.second,
          },
        });
      }
    }

    const index: number = stated.findIndex((one) => one.body === body);
    let entry: IAutoMovieResolvedPieces = stated[index]!;
    let ownedCoords: (IAutoMovieStagedCurve | null)[] | null = null;
    const flushCoords = (): void => {
      if (ownedCoords !== null) {
        entry = { ...entry, coordinates: ownedCoords };
        ownedCoords = null;
      }
    };
    for (const plan of group) {
      const time: IAutoMovieMotionInterval = {
        start: begin,
        end: Math.max(begin, plan.until),
      };
      const write = (
        kind: IAutoMovieStagedCurve["kind"],
        before: IAutoMovieStagedCurve | null,
        curve: IAutoMovieStagedCurve | null,
        values: Float64Array,
      ): IAutoMovieStagedCurve => overwriteCurve({
        kind,
        before,
        curve,
        values,
        time,
        life,
      });
      if (plan.freedom === "root") {
        // Without a way to lay behind the start of its life, a rest section stands where its holder leaves it.
        if (laid === null && begin > life.start) continue;
        flushCoords();
        const { position, rotation } = now.root;
        entry = {
          ...entry,
          place: write("place", entry.place, laid?.place ?? null, Float64Array.of(position.x, position.y, position.z)),
          attitude: write("attitude", entry.attitude, laid?.attitude ?? null, Float64Array.of(rotation.x, rotation.y, rotation.z, rotation.w)),
        };
        led.push(
          ...sections
            .filter((one) => one.body === body && one.by === "rest")
            .map(({ interval }): IMovement.ILed => ({
              body, interval: { start: Math.max(begin, interval.start), end: Math.min(time.end, interval.end) },
            }))
            .filter(({ interval }) => interval.start < interval.end || (interval.start === interval.end && life.start === life.end)),
        );
      } else {
        const { freedom } = plan;
        if (ownedCoords === null) ownedCoords = [...entry.coordinates];
        ownedCoords[freedom] = write(
          "scalar",
          ownedCoords[freedom]!,
          laid?.coordinates[freedom] ?? null,
          now.values.slice(freedom, freedom + 1),
        );
        if (rollingOf(body, freedom).includes(begin))
          taken.push({ body, coordinate: freedom, second: begin });
      }
      // A later list goes on from here, and only the last one meets the base.
      const peerStarts: readonly number[] = startsByFreedom.get(`${body}/${plan.freedom}`) ?? [];
      let isFollowed: boolean = false;
      for (let i: number = 0; i < peerStarts.length; ++i) {
        const s: number = peerStarts[i]!;
        if (begin < s && s <= plan.until) {
          isFollowed = true;
          break;
        }
      }
      if (isFollowed) continue;
      const { freedom } = plan;
      const runs: boolean = timed.rates.some(
        (one) => one.body === body && one.coordinate === freedom && one.interval.start === plan.until,
      );
      const continuingBases: readonly number[] = basesAt(
        staging,
        schedule.seconds,
        plan.until,
      ).filter((number) => statementInterval(staging, schedule.seconds, number).end > plan.until);
      const hasBase: boolean = statedBy(staging, continuingBases)(body, freedom);
      if (!runs && hasBase) {
        flushCoords();
        const over: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = takeOver(
          {
            passes,
            staging,
            pieces: entry,
            freedom,
            second: plan.until,
            ramp: rampAt(timed, body, plan.until),
          },
        );
        if (!over.success) return over;
        entry = over.value;
      }
      if (freedom === "root") continue;
      if (timed.rates.some((one) => one.body === body && one.coordinate === freedom)) {
        flushCoords();
        const ran: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = layRates(
          timed,
          entry,
          freedom,
          begin,
        );
        if (!ran.success) return ran;
        entry = ran.value;
      }
    }
    flushCoords();
    stated[index] = entry;
    return { success: true, value: null };
  };
  let dirtyForRoot: boolean = false;
  for (const group of grouped) {
    const first: IApproachPlan = group[0]!;
    const hasRoot: boolean = group.some(({ freedom }) => freedom === "root");
    if (
      dirtyForRoot &&
      hasRoot &&
      first.start > schedule.seconds[staging.bodies[first.body]!.from]!
    ) {
      const mid: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
        ...start,
        stated,
        led,
        taken,
        corrections,
      });
      if (!mid.success) return mid;
      referencePieces = mid.value.pieces;
      dirtyForRoot = false;
    }
    const done: IAutoMovieStagingResult<null> = layGroup(group);
    if (!done.success) return done;
    dirtyForRoot = true;
  }

  const played: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
    ...start,
    stated,
    led,
    taken,
    corrections,
  });
  return played.success
    ? { success: true, value: { movement: played.value, beyond } }
    : played;

  /** The state from which a list sets off. */
  function stateAt(
    body: number,
    second: number,
    stands: boolean,
    life: IAutoMovieMotionInterval,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody> {
    const first: IPosedTarget | undefined = targets.find(
      (one) => one.second === second,
    );
    const posed: IAutoMovieResolvedPose.IBody | undefined = first?.knot.pose.bodies.find(
      (one) => one.body === body,
    );
    const read = (
      pieces: readonly IAutoMovieResolvedPieces[],
    ): IAutoMovieStagingResult<IAutoMovieResolvedPose> =>
      readPose({
        passes,
        staging,
        pieces,
        bodies: [body],
        second,
        side: second === life.start ? "right" : "left",
      });
    const before: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read(
      referencePieces,
    );
    if (!before.success) return before;
    const entry: IAutoMovieResolvedPieces = stated.find(
      (one) => one.body === body,
    )!;
    // The root has curves of its own here only behind a target that has placed it.
    const isPlaced: boolean = second !== resumed &&
      entry.place !== null &&
      led.some((
      one,
    ) => one.body === body && one.interval.start < second && second <= one.interval.end);
    const now: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read([
      {
        ...entry,
        holder: -1,
        place: entry.place ?? standCurve("place", [0, 0, 0], life),
        attitude: entry.attitude ?? standCurve("attitude", [0, 0, 0, 1], life),
      },
    ]);
    if (!now.success) return now;
    const own: IAutoMovieResolvedPose.IBody = now.value.bodies[0]!;
    const rooted: IAutoMovieResolvedPose.IBody = isPlaced
      ? own
      : before.value.bodies[0]!;
    const values: Float64Array = own.values.slice();
    // Before its first target a body has no way that could have led it to this pose.
    if (posed !== undefined && second === life.start)
      for (const { body: other, coordinates } of first!.laid)
        if (other === body)
          for (const coordinate of coordinates)
          values[coordinate] =
          posed.values[coordinate]!;
    const isRootPosed: boolean =
      posed !== undefined &&
        second === life.start &&
        first!.laid.some((one) => one.body === body && one.root);
    // At its first second a body moves as its start says.
    const begun: IAutoMovieResolvedPose.IBody | null =
      second === life.start
        ? (starts.value!.bodies.find((one) => one.body === body) ?? null)
        : null;
    const hasTargetRates: boolean =
      posed !== undefined &&
      posed.rates !== null &&
      posed.rates.some((rate) => rate !== 0);
    const rates: Float64Array | null =
      stands && !hasTargetRates
        ? new Float64Array(values.length)
        : ((begun ?? own).rates?.slice() ?? null);
    // A coordinate that has rolled until now goes on from where that has led it.
    const played: IAutoMovieResolvedPose.IBody = before.value.bodies[0]!;
    const above: ReturnType<typeof sumAdded> = sumAdded(
      start.added,
      body,
      second,
      "left",
    );
    for (const coordinate of values.keys()) {
      if (!rollingOf(body, coordinate).includes(second)) continue;
      values[coordinate] =
        played.values[coordinate]! - (above?.values[coordinate] ??
        0);
      if (rates !== null && !stands)
        rates[coordinate] = (played.rates?.[coordinate] ??
        0) - (above?.rates[coordinate] ??
        0);
    }
    return {
      success: true,
      value: {
        body,
        root: isRootPosed ? posed!.root : rooted.root,
        values,
        velocity: stands
          ? { linear: ZERO, angular: ZERO }
          : (begun ?? rooted).velocity,
        rates,
      },
    };
  }
}

/**
 * Plans of one body with the same begin and the same targets, in order of time.
 *
 * Where a way passes poses, only what goes there by the same approach passes them with it.
 */
function groupPlans(
  plans: readonly IApproachPlan[],
  passed: readonly IPassedPose[],
): readonly (readonly IApproachPlan[])[] {
  const meetKey = ({ target, statement }: IApproachPlan.IMeet): string =>
    passed.some((one) => one.target === target && one.statement === statement)
      ? `${target}:${statement}`
      : `${target}`;
  const groups: Map<string, IApproachPlan[]> = new Map();
  for (const plan of plans) {
    const key: string = `${plan.body}/${plan.start}/${plan.stands}/${plan.paced?.statement}/${plan.meets.map(meetKey).join(",")}`;
    let list: IApproachPlan[] | undefined = groups.get(key);
    if (list === undefined) {
      list = [];
      groups.set(key, list);
    }
    list.push(plan);
  }
  return [...groups.values()].sort((a, b) => a[0]!.start - b[0]!.start);
}
