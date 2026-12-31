import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { rollingEnds } from "../contact-resting/rollingEnds";
import { cutCurve } from "../curve-writing/cutCurve";
import { overwriteCurve } from "../curve-writing/overwriteCurve";
import { runInto } from "../curve-writing/runInto";
import { standCurve } from "../curve-writing/standCurve";
import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import type { IAddedLayer } from "../frame-adding/IAddedLayer";
import { lessAdded } from "../frame-adding/lessAdded";
import { sumAdded } from "../frame-adding/sumAdded";
import { placeStarts } from "../frame-moving/placeStarts";
import { readPose } from "../frame-moving/readPose";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { holderLink } from "../frame-owners/holderLink";
import type { IStated } from "../joint-keeping/IStated";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import { keepSolvedRest } from "../joint-keeping/keepSolvedRest";
import { layKeys } from "../joint-keeping/layKeys";
import { layRates } from "../joint-keeping/layRates";
import { roundedArrival } from "../joint-keeping/roundedArrival";
import { statedBy } from "../joint-keeping/statedBy";
import { stopBehind } from "../joint-keeping/stopBehind";
import { takeOver } from "../joint-keeping/takeOver";
import type { IMadeMovement } from "../leg-solving/IMadeMovement";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { holdFindings } from "../leg-solving/holdFindings";
import { playMovement } from "../leg-solving/playMovement";
import { cutPieces } from "../piece-joining/cutPieces";
import { groupPieces } from "../piece-joining/groupPieces";
import { reuseCurves } from "../piece-joining/reuseCurves";
import { basesAt } from "../root-carrying/basesAt";
import { rampAt } from "../root-carrying/rampAt";
import { rootSections } from "../root-carrying/rootSections";
import { borderSpeed } from "../schedule-setting/borderSpeed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { nameSecond } from "../staging-opening/nameSecond";
import { EASED_PRODUCT } from "./EASED_PRODUCT";
import type { IApproachPlan } from "./IApproachPlan";
import type { IPassedPose } from "./IPassedPose";
import type { IPosedTarget } from "./IPosedTarget";
import { PLAIN_APPROACH } from "./PLAIN_APPROACH";
import { earliestShare } from "./earliestShare";
import { hangWays } from "./hangWays";
import { playSources } from "./playSources";
import { preparePeakShapes } from "./preparePeakShapes";

/** The movement with the ways between its targets. */
interface ILaid {
  readonly movement: IMovement;

  /** Begins adjusted to the rates of earlier ways, for the passage and the report. */
  readonly plans?: readonly IApproachPlan[];

  /** Coordinates that go further than they were asked. */
  readonly beyond: readonly AutoMovieKinematicsStagingReporting.IAssumed[];
}

/** What the ways of the targets change in the inputs of a movement. */
type IPlayed = Pick<IMovement, "stated" | "led" | "taken" | "corrections">;

type IHungWays = NonNullable<ReturnType<typeof hangWays>["value"]>;

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Lay the way of each freedom through the poses of its targets.
 *
 * Freedoms of one body that meet the same targets from the same second on are laid by one
 * call, or by the pace of the keys that lead them there. The curves are written into what
 * the bases state, so nobody later has to know which of both a curve is from. A freedom
 * without a further target stays where its last one has left it. One that runs at a rate behind
 * its way does so from where that has led it. A way that a contact stops with a stated speed does not slow down
 * for a rest of its own, so it goes there by one cubic where nobody states how it goes.
 *
 * A way goes to its pose without what is added there, so both together meet it. An addition that
 * trails or measures the movement below is another one when its leader has got a way. Then the ways
 * are laid again to the poses without the new ones, unless nobody would see the difference. In a row of
 * trailing coordinates each laying settles one more, so there is one for each such addition at most, and
 * none for any other.
 *
 * A body whose ways come out as they were laid before keeps everything that was made from them.
 *
 * The way of a root that hangs on a link is laid and written in the axes of that link, from one place on it to the
 * next. A body that only rides there stands still in them.
 *
 * @param start The movement without the ways of these targets, with the additions that were laid
 *   last.
 * @param targets In order of time, with the poses that are played.
 * @param passed The poses on the ways to targets whose approach asks for a straighter one, in order of time.
 * @param before What was laid last from the same start. Absent, nothing.
 */
export function layApproaches(
  timed: ITimed,
  start: IMovement,
  targets: readonly IPosedTarget[],
  plans: readonly IApproachPlan[],
  passed: readonly IPassedPose[] = [],
  preview?: {
    readonly changed: ReadonlyMap<number, readonly number[]>;
    readonly pieces: readonly IAutoMovieResolvedPieces[];
  },
  before?: IMovement,
  shapeOf: ReturnType<typeof preparePeakShapes> = preparePeakShapes(timed.passes),
): IAutoMovieStagingResult<ILaid> {
  const { staging, schedule: { seconds } } = timed;
  const most: number = start.added.statements.filter(readsBelow).length;
  const marks = most === 0
    ? []
    : [...new Set([seconds[0]!, ...targets.map(({ second }) => second), seconds[1]!])].sort(
        (a, b) => a - b,
      );
  /** The longer of both times from a second to the targets around it. No piece of a way beside it lasts longer. */
  const lengthAt = (second: number): number => {
    const next = afterSecond(marks, second);
    const prior = marks[next - 1] === second ? next - 2 : next - 1;
    return Math.max(
      second - (marks[prior] ?? -Infinity),
      (marks[next] ?? Infinity) - second,
    );
  };
  const passages = new Map<string, number[]>();
  for (const [index, { target, statement }] of passed.entries()) {
    const key = `${target}:${statement}`;
    let list = passages.get(key);
    if (list === undefined) passages.set(key, list = []);
    list.push(index);
  }
  const hung = hangWays(timed, targets, plans, passed, passages);
  if (!hung.success) return hung;
  let previous: IMovement | undefined = before;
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
      passages,
      hung.value,
      laying === 0 ? "" : `/${laying}`,
      shapeOf,
      preview,
      previous,
    );
    if (!laid.success) return laid;
    if (laying >= most) {
      held.release();
      return laid;
    }
    previous = laid.value.movement;
    ({ added } = previous);
    const next: readonly IPosedTarget[] = lessAll(added, targets);
    const between: readonly IPassedPose[] = lessPassed(added, passed);
    const isSame: boolean =
      next.every((one, index) => isSamePose(staging, lengthAt(one.second), comingTo(one), comingTo(led[index]!))) &&
      between.every(({ pose, second }, index) => isSamePose(staging, lengthAt(second), pose, drawn[index]!.pose));
    if (isSame) {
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
    const { second, knot } = target;
    const pose: IAutoMovieResolvedPose = lessAdded(added, knot.pose, second);
    return pose === knot.pose
      ? target
      : {
          ...target,
          knot: {
            ...knot,
            pose,
            ...(knot.before && { before: lessAdded(added, knot.before, second) }),
          },
        };
  });
}

/** The pose of a target with the rates with which a way comes to it. */
function comingTo(
  { knot: { pose, before } }: IPosedTarget,
): IAutoMovieResolvedPose {
  return before ?? pose;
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

/**
 * Whether the ways to both poses are one within a tenth of the tolerance, which leaves the rest to what lies on them.
 *
 * A rate that differs by `r` at the end of a cubic of `h` seconds moves it by at most `4/27 r h`.
 */
function isSamePose(
  { bodies, staging: { tolerance } }: IAutoMovieResolvedStaging,
  length: number,
  a: IAutoMovieResolvedPose,
  b: IAutoMovieResolvedPose,
): boolean {
  return a === b || a.bodies.every((one, index) => {
    const other: IAutoMovieResolvedPose.IBody = b.bodies[index]!;
    if (one === other) return true;
    const { rig } = bodies[one.body]!;
    return one.values.every((value, coordinate) => {
      const off: number = Math.abs(value - other.values[coordinate]!);
      const faster: number = Math.abs((one.rates?.[coordinate] ?? 0) - (other.rates?.[coordinate] ?? 0));
      return (off === 0 && faster === 0) ||
        off + (4 / 27) * faster * length <= AutoMovieKinematicsCoordinateTolerance.read({ rig, coordinate, tolerance }) / 10;
    });
  });
}

/**
 * Lay the ways of all plans once.
 *
 * @param targets In order of time, with the poses that the ways themselves meet.
 * @param passed The poses to which they are drawn between their targets.
 * @param hung The poses of the roots whose ways lie in the axes of their bearers.
 * @param part What the names of the answers end with.
 */
function layOnce(
  timed: ITimed,
  start: IMovement,
  targets: readonly IPosedTarget[],
  plans: readonly IApproachPlan[],
  passed: readonly IPassedPose[],
  passages: ReadonlyMap<string, readonly number[]>,
  hung: IHungWays,
  part: string,
  shapeOf: ReturnType<typeof preparePeakShapes>,
  preview?: {
    readonly changed: ReadonlyMap<number, readonly number[]>;
    readonly pieces: readonly IAutoMovieResolvedPieces[];
  },
  before?: IMovement,
): IAutoMovieStagingResult<ILaid> {
  const { passes, staging, schedule } = timed;
  const { tolerance } = staging.staging;
  const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts({
    passes,
    staging,
  });
  if (!starts.success) return starts;
  const stated: IAutoMovieResolvedPieces[] = [...start.stated];
  /** Where the entry of each body stands in `stated`. */
  const indexes: ReadonlyMap<number, number> = new Map(
    stated.map(({ body }, index) => [body, index]),
  );
  const targetAt: ReadonlyMap<number, IPosedTarget> = new Map(
    targets.map((one) => [one.second, one]),
  );
  const led: IMovement.ILed[] = [...start.led];
  const taken: IMovement.ITaken[] = [...start.taken];
  const beyond: AutoMovieKinematicsStagingReporting.IAssumed[] = [];
  const sections: ReturnType<typeof rootSections> = rootSections(timed, true);
  const sectionsOf = staging.bodies.map((): (typeof sections)[number][] => []);
  for (const section of sections) sectionsOf[section.body]!.push(section);
  const ledByBody = staging.bodies.map((): IMovement.ILed[] => []);
  for (const one of led) ledByBody[one.body]!.push(one);
  const ratesByJoint = new Map<string, ITimed["rates"][number][]>();
  for (const run of timed.rates) {
    const key = `${run.body}/${run.coordinate}`;
    let list = ratesByJoint.get(key);
    if (list === undefined) ratesByJoint.set(key, list = []);
    list.push(run);
  }
  /** What the bases that go on behind a second state, by that second. */
  const statedBehind: Map<number, IStated> = new Map();
  const isStatedBehind = (
    body: number,
    freedom: "root" | number,
    second: number,
  ): boolean => {
    let stated: IStated | undefined = statedBehind.get(second);
    if (stated === undefined) {
      stated = statedBy(staging, basesAt(staging, schedule.seconds, second).filter((
        number,
      ) =>
        statementInterval(staging, schedule.seconds, number).end > second));
      statedBehind.set(second, stated);
    }
    return stated(body, freedom);
  };
  /** The second at which a later leg begins, or negative infinity. */
  const resumed: number = timed.begin === 0
    ? -Infinity
    : schedule.seconds[timed.begin]!;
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
  for (const starts of startsByFreedom.values()) starts.sort((a, b) => a - b);
  // A previous solve fades to the original movement after its last knot.
  // When the next approach takes over in that tail it starts at the played
  // pose. Keep every solved knot, but do not add the old fade to the new way.
  const inherited = new Map<string, Set<"root" | number>>();
  const corrections: readonly IAutoMovieResolvedPieces[] = start.corrections.flatMap((
    one,
  ) => {
    const { body, interval: { start: from, end } } = one;
    const until = (
      freedom: "root" | number,
      curve: IAutoMovieStagedCurve,
    ): number => {
      const begins = startsByFreedom.get(`${body}/${freedom}`);
      if (!begins) return end;
      // A resumed root already starts at the played pose of the preceding leg.
      if (freedom === "root" && begins.includes(resumed) && resumed < end)
        return resumed;
      if (one.fadeFrom === undefined) return end;
      // Keep any later base key inserted between contacts as well.
      const last = Math.max(one.fadeFrom, curve.times.at(-2) ?? end);
      let cut = end;
      // A new leg can start its approach at the first instant of the
      // outgoing fade. The played left side already carries that offset.
      for (const second of begins)
        if ((from < second || (from === resumed && second === from)) &&
          last <= second && second < cut) cut = second;
      if (cut < end) {
        const key = `${body}/${cut}`;
        const axes = inherited.get(key) ?? new Set<"root" | number>();
        axes.add(freedom);
        inherited.set(key, axes);
      }
      return cut;
    };
    // A correction from a solve contains either a root or a set of joints.
    if (one.place !== null) {
      const cut = until("root", one.place);
      if (cut === end) return [one];
      return from < cut ? [cutPieces(one, { start: from, end: cut })] : [];
    }
    const ends = one.coordinates.map((curve, index) => curve === null ? end : until(index, curve));
    if (ends.every((cut) => cut === end)) return [one];
    // Joint corrections share knots but may be taken over at different seconds.
    const parts: IAutoMovieResolvedPieces[] = [];
    for (const cut of new Set(ends)) {
      if (cut === from) continue;
      const coordinates = one.coordinates.map((curve, i) => ends[i] === cut ? curve : null);
      const still = one.still.map((value, i) => ends[i] === cut ? value : 0);
      if (
        coordinates.every((curve) => curve === null) && still.every((value) => value === 0)
      )
        continue;
      parts.push(cutPieces({ ...one, coordinates, still }, { start: from, end: cut }));
    }
    return parts;
  });
  const rollingCache: Map<string, readonly number[]> = new Map();
  const rollingOf = (
    body: number,
    freedom: "root" | number,
  ): readonly number[] => {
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
  const bodyCount: number = staging.bodies.length;
  let dependencies: ReturnType<typeof buildPlayDependencies> | undefined;
  /** What the last movement was played from. A way that comes out as it was there keeps its curves. */
  let played: IPlayed = before ?? start;
  let referencePieces: readonly IAutoMovieResolvedPieces[] = start.pieces;
  let referenceMade: IMadeMovement | undefined = (before ?? start).made;
  /** How many bodies have the same ways now as in an earlier movement. */
  const sameWays = (earlier: IPlayed): number =>
    stated.filter(
      (one, index) => reuseCurves(one, earlier.stated[index]) === earlier.stated[index],
    ).length;
  /** Play the ways as far as they are laid, or only those of some bodies. Every other one stays as it was played last. */
  const play = (
    needed: ReadonlySet<number> | null,
  ): IAutoMovieStagingResult<IMovement> => {
    // A way that was played before it was whole has replaced what is known of the whole one, so the
    // whole movement goes on from whichever of both has more of its bodies as they are now.
    const isBefore: boolean = needed === null &&
      before !== undefined &&
      sameWays(before) >= sameWays(played);
    const last: IPlayed = isBefore ? before! : played;
    const join = <One extends { readonly body: number }>(
      old: readonly One[],
      now: readonly One[],
    ): readonly One[] =>
      needed === null
        ? now
        : [
            ...old.filter(({ body }) => !needed.has(body)),
            ...now.filter(({ body }) => needed.has(body)),
          ];
    const known = groupPieces(last.corrections);
    const inputs: IPlayed = {
      stated: stated.map((one, index) =>
        needed === null || needed.has(one.body)
          ? reuseCurves(one, last.stated[index])
          : last.stated[index]!,
      ),
      led: join(last.led, led),
      taken: join(last.taken, taken),
      corrections: join(
        last.corrections,
        (needed === null ? corrections : corrections.filter(({ body }) => needed.has(body))).map(
          (one) => known.get(one.body)?.find((other) => reuseCurves(one, other) === other) ?? one,
        ),
      ),
    };
    const answer: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
      ...start,
      ...inputs,
      made: isBefore ? before!.made : referenceMade,
    });
    if (!answer.success) return answer;
    played = inputs;
    referenceMade = answer.value.made;
    return answer;
  };
  let adjusted: Map<IApproachPlan, IApproachPlan> | undefined;
  const layGroup = (
    group: readonly IApproachPlan[],
  ): IAutoMovieStagingResult<{ readonly changed: boolean; readonly changedRoot: boolean }> => {
    const first: IApproachPlan = group[0]!;
    const { body, start: begin, stands, paced, meets } = first;
    const { from, to, rig } = staging.bodies[body]!;
    const life: IAutoMovieMotionInterval = {
      start: schedule.seconds[from]!,
      end: schedule.seconds[to]!,
    };
    const byFreedom = new Map<"root" | number, IApproachPlan>();
    for (const plan of group)
      if (!byFreedom.has(plan.freedom)) byFreedom.set(plan.freedom, plan);
    const root = byFreedom.get("root");
    const coordinates: readonly number[] = group.flatMap(
      ({ freedom }) => (freedom === "root" ? [] : [freedom]),
    );
    const own = root === undefined ? undefined : hung.get(root);
    const state: IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody> = stateAt(
      body,
      begin,
      stands,
      life,
      stands && meets.length ? comingTo(targets[meets[0]!.target]!).bodies.find((one) => one.body === body) : undefined,
      own?.from.root,
    );
    if (!state.success) return state;
    const now: IAutoMovieResolvedPose.IBody = state.value;
    /** The body with its root in the axes in which its way lies. */
    const within = (
      pose: IAutoMovieResolvedPose,
      hangs: IAutoMovieResolvedPose.IBody | undefined,
    ): IAutoMovieResolvedPose => ({
      bodies: pose.bodies.filter((one) => one.body === body).map((one) =>
        (hangs === undefined ? one : { ...one, root: hangs.root, velocity: hangs.velocity })),
    });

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
          until: group.reduce(
            (end, plan) => Math.max(end, plan.until),
            -Infinity,
          ),
          targets: meets.map(({ target }) => targets[target]!),
          part,
        },
      );
      if (!answer.success) return answer;
      laid = answer.value;
    } else if (meets.length > 0) {
      // All lists of a group meet the same targets, and that of the root leads the rest.
      const stops: Map<number, number | null> = new Map();
      const valueAt = (number: number): IAutoMovieResolvedPose.IBody => comingTo(targets[number]!).bodies.find(
        (one) => one.body === body,
      )!;
      // layTrack runs the initial rate out over the full first interval,
      // even when the step itself sets off later. Use the rate of the
      // actual departure here, after all earlier targets have been fitted.
      let changedTime = false;
      for (const plan of group) {
        const meet = plan.meets[0]!;
        const { delay } = meet;
        const axis = plan.freedom;
        if (!delay || axis === "root") continue;
        const initial = now.rates?.[axis] ?? 0;
        let at = delay.delayed;
        if (initial !== 0) {
          const to = valueAt(meet.target);
          const second = targets[meet.target]!.second;
          const run = initial * ((second - begin) / 2);
          const chord = to.values[axis]! - now.values[axis]!;
          const rate = to.rates?.[axis] ?? 0;
          const left = chord - run;
          const speed = Math.sign(left) * rate;
          const way = Math.abs(left);
          at = delay.begin;
          // Only a forward step can need a later begin. It still runs
          // toward the same stop as the original requested arrival rate.
          if (way > 0 && speed * (second - at) >= EASED_PRODUCT * way) {
            const step = earliestShare(
              passes,
              meet.time.peak,
              way,
              delay.room,
              delay.near,
              false,
              shapeOf(meet.time.peak),
            );
            if (!step.success) return step;
            const seconds = (step.value.product * way) / speed;
            if (seconds > 0) at = second - seconds;
          }
          // layTrack also bounds the rate on the whole displacement when
          // the ends are distinct. Do not lengthen the step past that bound.
          if (at < delay.delayed && rate * chord * (second - at) >= EASED_PRODUCT * (chord * chord)) {
            const unit = AutoMovieKinematicsCoordinateTolerance.read({ rig, coordinate: axis, tolerance });
            if (chord * chord > unit * unit) at = delay.delayed;
          }
        }
        if (at === meet.time.begin) continue;
        const next = { ...meet, time: { ...meet.time, begin: at } };
        (adjusted ??= new Map()).set(plan, {
          ...plan, meets: [next, ...plan.meets.slice(1)],
        });
        changedTime = true;
      }
      if (changedTime) group = group.map((plan) => adjusted!.get(plan) ?? plan);
      const leading: IApproachPlan = root === undefined ? group[0]! : root;
      const final = meets.at(-1)!.target;
      const there = valueAt(final);
      const prior = meets.at(-2);
      const earlier = prior === undefined ? now : valueAt(prior.target);
      const extra = coordinates.length === 0
        ? null
        : sumAdded(start.added, body, targets[final]!.second, "left");
      for (const { freedom, meets: own } of group) {
        if (freedom === "root") continue;
        const { target, time } = own.at(-1)!;
        const { second } = targets[target]!;
        const from: number = earlier.values[freedom]!;
        const value: number = there.values[freedom]!;
        const stop: IAutoMovieStagingResult<number | null> = stopBehind(passes, {
          time,
          second,
          way: value - from,
          rate: there.rates?.[freedom] ?? null,
          // The range counts for what is played, with the additions.
          value: value + (extra?.values[freedom] ?? 0),
          least: rig.coordinates[freedom]!.least,
          most: rig.coordinates[freedom]!.most,
        });
        if (!stop.success) return stop;
        stops.set(freedom, stop.value);
      }
      const limits: readonly ReturnType<typeof coordinateLimits>[] = coordinates.map(
        (one) => coordinateLimits(staging.bodies[body]!.id, rig, one),
      );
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
            pose: within(comingTo(targets[target]!), own?.at.get(target)),
            // One that lies before this way belongs to another body, which sets off earlier for the same target.
            through: (passages.get(`${target}:${statement}`) ?? []).flatMap((
              index,
            ) => {
              const one = passed[index]!;
              return one.second > (k === 0 ? begin : targets[all[k - 1]!.target]!.second)
                ? [{ second: one.second, pose: within(one.pose, own?.through.get(index)) }]
                : [];
            }),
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
              ...(own !== undefined && { in: "bearer" as const }),
              coordinates: Int32Array.from(coordinates),
              tolerances: Float64Array.from(coordinates, (coordinate) =>
                AutoMovieKinematicsCoordinateTolerance.read({ rig, coordinate, tolerance }),
              ),
              speeds: Float64Array.from(limits, ({ speed }) => speed?.limit.value ?? Infinity),
              accelerations: Float64Array.from(limits, ({ acceleration }) => acceleration?.limit.value ?? Infinity),
              leasts: Float64Array.from(coordinates, (coordinate) => rig.coordinates[coordinate]!.least),
              mosts: Float64Array.from(coordinates, (coordinate) => rig.coordinates[coordinate]!.most),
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
        // Only the speed at a target can be missed. The pose solve chose it, and the report measures the wish behind it.
        const told: typeof finding = finding.kind === "missed"
          ? { ...finding, severity: "warning" }
          : finding;
        passes.tell(
          met === undefined
            ? { ...told, segments: ["bodies", body] }
            : placeFinding(staging, met.statement, { ...told, segments: [] }),
        );
      }
      // Where nothing could be laid the body keeps what it has.
      laid = answer.value.pieces[0] ?? null;
      for (const one of answer.value.beyond) {
        const freedom: "root" | number = typeof one.coordinate === "number"
          ? one.coordinate
          : "root";
        const own = byFreedom.get(freedom)!;
        // What the way would do behind a touch is not played.
        if (one.second > (touchOf(own) ?? Infinity)) continue;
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

    const index: number = indexes.get(body)!;
    const beforeEntry: IAutoMovieResolvedPieces = stated[index]!;
    const beforeLedLen: number = led.length;
    const beforeTakenLen: number = taken.length;
    let entry: IAutoMovieResolvedPieces = beforeEntry;
    let changedRoot: boolean = false;
    let ownedCoords: (IAutoMovieStagedCurve | null)[] | null = null;
    const flushCoords = (): void => {
      if (ownedCoords !== null) {
        entry = { ...entry, coordinates: ownedCoords };
        ownedCoords = null;
      }
    };
    const pending: Parameters<typeof takeOver>[2][number][] = [];
    const finish = (): IAutoMovieStagingResult<IAutoMovieResolvedPieces> => {
      flushCoords();
      if (pending.length === 0) return { success: true, value: entry };
      const answer = takeOver(timed, entry, pending);
      pending.length = 0;
      return answer;
    };
    for (const plan of group) {
      const time: IAutoMovieMotionInterval = {
        start: begin,
        end: Math.max(begin, plan.until),
      };
      const touch: number | null = touchOf(plan);
      const write = (
        kind: IAutoMovieStagedCurve["kind"],
        before: IAutoMovieStagedCurve | null,
        curve: IAutoMovieStagedCurve | null,
        values: Float64Array,
      ): IAutoMovieStagedCurve => overwriteCurve({
        kind,
        before,
        curve: curve === null || touch === null
          ? curve
          : kind === "attitude" || !isPlain(plan)
            ? cutCurve(curve, time.start, touch)
            : runInto(
                curve,
                Math.max(
                  plan.meets.at(-1)!.time.begin,
                  targets[plan.meets.at(-2)?.target ?? -1]?.second ?? time.start,
                ),
                touch,
              ),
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
        changedRoot = true;
        for (const section of sectionsOf[body]!) {
          if (section.by !== "rest") continue;
          const interval = {
            start: Math.max(begin, section.interval.start),
            end: Math.min(time.end, section.interval.end),
          };
          if (
            interval.start > interval.end ||
            (interval.start === interval.end &&
            life.start !== life.end)
          )
            continue;
          const way: IMovement.ILed = {
            body,
            interval,
            ...(own === undefined ? {} : { in: "bearer" as const }),
          };
          led.push(way);
          ledByBody[body]!.push(way);
        }
      } else {
        const { freedom } = plan;
        if (ownedCoords === null) ownedCoords = [...entry.coordinates];
        ownedCoords[freedom] = write(
          "scalar",
          ownedCoords[freedom] ?? (inherited.get(`${body}/${begin}`)?.has(freedom)
            ? standCurve("scalar", [entry.still[freedom]!], life)
            : null),
          laid?.coordinates[freedom] ?? null,
          now.values.slice(freedom, freedom + 1),
        );
        const { least, most } = rig.coordinates[freedom]!;
        // A hold can start a new plan at the preceding plan's last
        // target. Its first value comes from the rounded left evaluation.
        const arrival = targetAt.get(begin);
        if (arrival && arrival.laid.some((one) => one.body === body && one.coordinates.includes(freedom))) {
          const solved = arrival.knot.pose.bodies.find((one) => one.body === body);
          const value = solved?.values[freedom];
          if (value !== undefined && (value === least || value === most) && !solved?.rates?.[freedom])
            ownedCoords[freedom] = keepSolvedRest(ownedCoords[freedom]!, begin, value, value === most);
        }
        for (const { target } of plan.meets) {
          const goal = targets[target]!;
          if (goal.second > time.end || goal.second >= life.end) continue;
          const solved = comingTo(goal).bodies.find((one) => one.body === body);
          const value = solved?.values[freedom];
          if (value !== undefined && (value === least || value === most) && !solved?.rates?.[freedom])
            ownedCoords[freedom] = keepSolvedRest(ownedCoords[freedom]!, goal.second, value, value === most);
        }
        if (rollingOf(body, freedom).includes(begin))
          taken.push({ body, coordinate: freedom, second: begin });
      }
      // A later list goes on from here, and only the last one meets the base.
      const peerStarts: readonly number[] = startsByFreedom.get(`${body}/${plan.freedom}`) ??
        [];
      const next = peerStarts[afterSecond(peerStarts, begin)];
      if (next !== undefined && next <= plan.until) continue;
      const { freedom } = plan;
      const rates = ratesByJoint.get(`${body}/${freedom}`);
      if (
        !rates?.some((one) => one.interval.start === plan.until) &&
        isStatedBehind(body, freedom, plan.until)
      )
        pending.push({ freedom, second: plan.until, ramp: rampAt(timed, body, freedom, plan.until) });
      // A run reads the curve at its start. The other independent ways can return to base together.
      if (freedom !== "root" && rates !== undefined) {
        const over = finish();
        if (!over.success) return over;
        const ran: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = layRates(
          { ...timed, rates },
          over.value,
          freedom,
          begin,
        );
        if (!ran.success) return ran;
        entry = ran.value;
      }
    }
    const done = finish();
    if (!done.success) return done;
    entry = done.value;
    stated[index] = entry;
    const changed: boolean =
      entry !== beforeEntry ||
      led.length !== beforeLedLen ||
      taken.length !== beforeTakenLen;
    return { success: true, value: { changed, changedRoot } };
  };
  /** The ways that were laid so far, in their order. */
  const changes: number[] = [];
  const changed = staging.bodies.map((): number[] => []);
  const roots = staging.bodies.map((): number[] => []);
  /** How many of them the reference of each body has in it. */
  const known: Int32Array = new Int32Array(bodyCount);
  for (const group of grouped) {
    const first: IApproachPlan = group[0]!;
    const body: number = first.body;
    const begin: number = first.start;
    const lifeStart: number = schedule.seconds[staging.bodies[body]!.from]!;
    if (begin > lifeStart) {
      // One that hangs on a link begins where its target has it on that link, wherever the link is.
      const hasRoot: boolean = group.some(
        (plan) => plan.freedom === "root" && !hung.has(plan),
      );
      const inheritedHere = inherited.get(`${body}/${begin}`);
      const readsJoints: boolean = group.some(
        ({ freedom }) =>
          freedom !== "root" && (inheritedHere?.has(freedom) || rollingOf(body, freedom).includes(begin)),
      );
      const entry: IAutoMovieResolvedPieces = stated[indexes.get(body)!]!;
      const isPlaced: boolean =
        begin !== resumed &&
        !inheritedHere?.has("root") &&
        entry.place !== null &&
        isLedInWorld(body, begin);
      const needsRef: boolean = (hasRoot && !isPlaced) || readsJoints;
      if (needsRef && known[body]! < changes.length) {
        dependencies ??= buildPlayDependencies(timed, sections);
        const { direct, all, selfJointAffectsRoot } = dependencies;
        const deps = playSources(direct, all, body);
        const isRootAlone: boolean = !readsJoints &&
          !selfJointAffectsRoot[body];
        let mustReplay = false;
        for (const [source, limit] of deps) {
          const list = source === body && isRootAlone
            ? roots[source]!
            : changed[source]!;
          // Changes are recorded in time order, so only the first unseen one can decide.
          const first = list[afterSecond(list, known[body]! - 1)];
          if (
            first !== undefined &&
            (limit === Infinity ||
            changes[first]! <= Math.min(begin, limit))
          ) {
            mustReplay = true;
            break;
          }
        }
        if (mustReplay) {
          const needed: ReadonlySet<number> = new Set(deps.keys());
          const mid: IAutoMovieStagingResult<IMovement> = play(needed);
          if (!mid.success) return mid;
          referencePieces = [
            ...referencePieces.filter((one) => !needed.has(one.body)),
            ...mid.value.pieces.filter((one) => needed.has(one.body)),
          ];
          for (const src of needed) known[src] = changes.length;
        }
      }
    }
    const done = layGroup(group);
    if (!done.success) return done;
    if (done.value.changed) {
      changed[body]!.push(changes.length);
      if (done.value.changedRoot) roots[body]!.push(changes.length);
      changes.push(begin);
    }
  }

  const all: IAutoMovieStagingResult<IMovement> = play(null);
  return all.success
    ? {
        success: true,
        value: {
          movement: all.value,
          beyond,
          ...(adjusted && { plans: plans.map((plan) => adjusted!.get(plan) ?? plan) }),
        },
      }
    : all;

  /** The second at which a contact stops the last way of a freedom, or `null` where the way runs out by itself. */
  function touchOf({ meets }: IApproachPlan): number | null {
    const last: IApproachPlan.IMeet | undefined = meets.at(-1);
    if (last === undefined) return null;
    const { second, knot } = targets[last.target]!;
    // Only a touch gives a target two rates.
    return knot.before === undefined || (borderSpeed(staging.statements[last.statement]!, schedule.seconds, second, "left") ?? 0) === 0
      ? null
      : second;
  }

  /** Whether the author leaves open how the last way of a freedom goes, so that nothing but its ends shapes it. */
  function isPlain({ paced, meets }: IApproachPlan): boolean {
    const { target, statement, time: { peak, share }, beside }: IApproachPlan.IMeet = meets.at(
      -1,
    )!;
    return paced === null && share === PLAIN_APPROACH.pace.passes && peak === PLAIN_APPROACH.pace.peak && beside.length === 0 &&
      !passages.has(`${target}:${statement}`);
  }

  /** Whether a way or a mass has led a root through its places in the world up to a second. */
  function isLedInWorld(body: number, second: number): boolean {
    const ways = ledByBody[body]!;
    for (let index = ways.length - 1; index >= 0; --index) {
      const way = ways[index]!;
      if (way.interval.start < second && second <= way.interval.end)
        return way.in ===
        undefined;
    }
    return false;
  }

  /**
   * The state from which a list sets off.
   *
   * @param hangs Where the root is on the link that bears it, for a way that lies in the axes of that link.
   */
  function stateAt(
    body: number,
    second: number,
    stands: boolean,
    life: IAutoMovieMotionInterval,
    next: IAutoMovieResolvedPose.IBody | undefined,
    hangs?: IAutoMovieRigidTransform,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody> {
    const first: IPosedTarget | undefined = targetAt.get(second);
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
    const entry: IAutoMovieResolvedPieces = stated[indexes.get(body)!]!;
    const initialEntry: IAutoMovieResolvedPieces = start.stated[indexes.get(
      body,
    )!]!;
    const isPreviewed: boolean =
      preview !== undefined &&
      (preview.changed.get(second)?.includes(body) ?? false) &&
      entry.place === initialEntry.place &&
      entry.attitude === initialEntry.attitude;
    // The root has curves of its own here only behind a target that has placed it.
    const inheritedHere = inherited.get(`${body}/${second}`);
    const isPlaced: boolean = second !== resumed && !inheritedHere?.has("root") &&
      entry.place !== null &&
      isLedInWorld(body, second);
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
    const carriedCoords: number[] = [];
    for (
      let coordinate: number = 0;
      coordinate < own.values.length;
      ++coordinate
    ) {
      if (
        inheritedHere?.has(coordinate) ||
        rollingOf(body, coordinate).includes(second)
      )
        carriedCoords.push(coordinate);
    }
    let beforeBody: IAutoMovieResolvedPose.IBody | null = null;
    if (
      (hangs === undefined &&
      !isPlaced &&
      !isPreviewed) ||
      carriedCoords.length > 0
    ) {
      const before: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read(
        referencePieces,
      );
      if (!before.success) return before;
      beforeBody = before.value.bodies[0]!;
    }
    let previewBody: IAutoMovieResolvedPose.IBody | null = null;
    if (isPreviewed) {
      const previewed: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read(
        preview!.pieces,
      );
      if (!previewed.success) return previewed;
      previewBody = previewed.value.bodies[0]!;
    }
    const rooted: IAutoMovieResolvedPose.IBody =
      hangs !== undefined
        ? { ...own, root: hangs }
        : previewBody !== null
          ? previewBody
          : isPlaced
            ? own
            : beforeBody!;
    const isCaught: boolean =
      isPreviewed &&
      sectionsOf[body]!.some(
        (one) =>
          one.interval.end === second && one.holder === -1,
      ) &&
      sectionsOf[body]!.some(
        (one) =>
          one.interval.start === second && one.holder >= 0,
      );
    const values: Float64Array = own.values.slice();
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
    // Behind a touch it goes on as what holds it there, and not with the rate with which it came.
    const isTouched: boolean = first?.knot.before !== undefined;
    const rates: Float64Array | null =
      stands && (isTouched || !hasTargetRates)
        ? ((isTouched ? posed?.rates?.slice() : undefined) ?? new Float64Array(values.length))
        : ((begun ?? own).rates?.slice() ?? null);
    // Begin a hold at the solved stop. Feeding the rounded incoming
    // value into an eased approach would make a new movement back to it.
    if (posed && (second === life.start || (stands && !isTouched && !hasTargetRates)))
      for (const { body: other, coordinates } of first!.laid) {
        if (other !== body) continue;
        for (const coordinate of coordinates) {
          const value = posed.values[coordinate]!;
          if (second === life.start) {
            values[coordinate] = value;
            continue;
          }
          const curve = entry.coordinates[coordinate];
          if (!curve || carriedCoords.includes(coordinate)) continue;
          const { least, most } = staging.bodies[body]!.rig.coordinates[coordinate]!;
          const incoming = values[coordinate]!;
          // A hold may repeat an interior value too. A distinct target, even one
          // rounding step away, still has its own movement.
          const repeated = next !== undefined && Object.is(next.values[coordinate], value) &&
            (next.rates?.[coordinate] ?? 0) === 0;
          if ((repeated || value === least || value === most) &&
            roundedArrival(curve, second, incoming, value, repeated ? incoming > value : value === most))
            values[coordinate] = value;
        }
      }
    // Carry the incoming pose once, without adding the layer twice.
    if (carriedCoords.length > 0) {
      const played: IAutoMovieResolvedPose.IBody = beforeBody!;
      const above: ReturnType<typeof sumAdded> = sumAdded(
        start.added,
        body,
        second,
        "left",
      );
      for (let i: number = 0; i < carriedCoords.length; ++i) {
        const coordinate: number = carriedCoords[i]!;
        values[coordinate] =
          played.values[coordinate]! - (above?.values[coordinate] ?? 0);
        if (rates !== null && (!stands || inheritedHere?.has(coordinate)))
          rates[coordinate] =
            (played.rates?.[coordinate] ?? 0) - (above?.rates[coordinate] ?? 0);
      }
    }
    return {
      success: true,
      value: {
        body,
        root: isRootPosed && hangs === undefined ? posed!.root : rooted.root,
        values,
        velocity:
          hangs !== undefined || (stands && !inheritedHere?.has("root")) || isCaught
            ? { linear: ZERO, angular: ZERO }
            : (begun ?? rooted).velocity,
        rates,
      },
    };
  }
}

/** Index of the first mark strictly beyond a second, skipping all coincident marks. */
function afterSecond(marks: readonly number[], second: number): number {
  let lo = 0;
  let hi = marks.length;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (marks[mid]! <= second) lo = mid + 1;
    else hi = mid;
  }
  return lo;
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
  const straighter: ReadonlySet<string> = new Set(
    passed.map(({ target, statement }) => `${target}:${statement}`),
  );
  const meetKey = ({ target, statement }: IApproachPlan.IMeet): string => {
    const name: string = `${target}:${statement}`;
    return straighter.has(name) ? name : `${target}`;
  };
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

/** Direct sources that playMovement reads for holders, rolling layers or additions. */
function buildPlayDependencies(
  timed: ITimed,
  sections: ReturnType<typeof rootSections>,
): {
  readonly direct: readonly (ReadonlyMap<number, number> | undefined)[];
  readonly all: ReadonlySet<number>;
  readonly selfJointAffectsRoot: Uint8Array;
} {
  const { staging, schedule, rolling } = timed;
  const { seconds } = schedule;
  const count: number = staging.bodies.length;
  const direct = new Array<Map<number, number> | undefined>(count);
  const all = new Set<number>();
  const selfJointAffectsRoot: Uint8Array = new Uint8Array(count);
  if (timed.begin > 0) selfJointAffectsRoot.fill(1);

  const addEdge = (consumer: number, source: number, until: number): void => {
    if (consumer < 0 || consumer >= count || source < 0 || source >= count)
      return;
    if (consumer === source || all.has(consumer)) return;
    direct[consumer] ??= new Map<number, number>();
    const row = direct[consumer];
    if (until > (row.get(source) ?? -Infinity)) row.set(source, until);
  };
  const maxHeldTime = (frame: IAutoMovieResolvedFrame): number => {
    if (frame.type !== "derived") return -Infinity;
    let latest: number =
      frame.rule.type === "held" ? seconds[frame.moment]! : -Infinity;
    for (let i: number = 0; i < frame.of.length; ++i) {
      const inner: number = maxHeldTime(frame.of[i]!);
      if (inner > latest) latest = inner;
    }
    return latest;
  };

  // 1. Root-carrying sections and holder seams (`carryRoots` + `keepHolders`).
  for (let i: number = 0; i < sections.length; ++i) {
    const sec = sections[i]!;
    const consumer: number = sec.body;
    const secEnd: number = sec.interval.end;
    if (
      sec.holder >= 0 ||
      typeof sec.by === "number" ||
      typeof sec.by === "object"
    )
      selfJointAffectsRoot[consumer] = 1;
    if (sec.holder >= 0) {
      const bearer: number = holderLink(staging, consumer, sec.holder)?.body ??
        -1;
      if (bearer >= 0) addEdge(consumer, bearer, secEnd);
    }
    if (typeof sec.by === "number") {
      const rel = staging.statements[sec.by]!;
      let limit: number = secEnd;
      for (let f: number = 0; f < rel.frames.length; ++f) {
        const heldAt: number = maxHeldTime(rel.frames[f]!);
        if (heldAt > limit) limit = heldAt;
      }
      for (let b: number = 0; b < rel.bodies.length; ++b)
        addEdge(consumer, rel.bodies[b]!, limit);
      for (let f: number = 0; f < rel.frames.length; ++f) {
        const frameBodies: readonly number[] = bodiesOfFrame(rel.frames[f]!);
        for (let b: number = 0; b < frameBodies.length; ++b)
          addEdge(consumer, frameBodies[b]!, limit);
      }
    } else if (typeof sec.by === "object") {
      const inFrame: IAutoMovieResolvedFrame = sec.by.way.in;
      const limit: number = Math.max(secEnd, maxHeldTime(inFrame));
      const frameBodies: readonly number[] = bodiesOfFrame(inFrame);
      for (let b: number = 0; b < frameBodies.length; ++b)
        addEdge(consumer, frameBodies[b]!, limit);
    }
  }

  // 2. Rolling layers (`layRolling` recomputes the full layer when any referenced body moves).
  for (let i: number = 0; i < rolling.layers.length; ++i) {
    const layer = rolling.layers[i]!;
    selfJointAffectsRoot[layer.body] = 1;
    for (let j: number = 0; j < layer.leads.length; ++j) {
      const frames = staging.statements[layer.leads[j]!.statement]!.frames;
      for (let f: number = 0; f < frames.length; ++f) {
        const frameBodies: readonly number[] = bodiesOfFrame(frames[f]!);
        for (let b: number = 0; b < frameBodies.length; ++b)
          addEdge(layer.body, frameBodies[b]!, Infinity);
      }
    }
  }

  // 3. Additions (`layAdded`: measure-following additions can read any body; plain additions read their frames/bodies).
  for (let i: number = 0; i < staging.statements.length; ++i) {
    const resolved = staging.statements[i]!;
    if (resolved.statement.type !== "addition") continue;
    const targets: Set<number> = new Set<number>([
      ...resolved.bodies,
      ...resolved.coordinates.map(({ body }) => body),
    ]);
    const sources = resolved.statement.follows
      ? null
      : new Set([...targets, ...resolved.frames.flatMap(bodiesOfFrame)]);
    for (const consumer of targets) {
      selfJointAffectsRoot[consumer] = 1;
      if (sources === null) {
        all.add(consumer);
        direct[consumer] = undefined;
      } else {
        for (const source of sources) addEdge(consumer, source, Infinity);
      }
    }
  }
  return { direct, all, selfJointAffectsRoot };
}
