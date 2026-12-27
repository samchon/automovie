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
import { layKeys } from "../joint-keeping/layKeys";
import { layRates } from "../joint-keeping/layRates";
import { statedBy } from "../joint-keeping/statedBy";
import { stopBehind } from "../joint-keeping/stopBehind";
import { takeOver } from "../joint-keeping/takeOver";
import type { IMadeMovement } from "../leg-solving/IMadeMovement";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { holdFindings } from "../leg-solving/holdFindings";
import { playMovement } from "../leg-solving/playMovement";
import { cutPieces } from "../piece-joining/cutPieces";
import { reuseCurves } from "../piece-joining/reuseCurves";
import { basesAt } from "../root-carrying/basesAt";
import { rampAt } from "../root-carrying/rampAt";
import { rootSections } from "../root-carrying/rootSections";
import { borderSpeed } from "../schedule-setting/borderSpeed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { nameSecond } from "../staging-opening/nameSecond";
import type { IApproachPlan } from "./IApproachPlan";
import type { IPassedPose } from "./IPassedPose";
import type { IPosedTarget } from "./IPosedTarget";
import { PLAIN_APPROACH } from "./PLAIN_APPROACH";
import { hangWays } from "./hangWays";

/** The movement with the ways between its targets. */
interface ILaid {
  readonly movement: IMovement;

  /** Coordinates that go further than they were asked. */
  readonly beyond: readonly AutoMovieKinematicsStagingReporting.IAssumed[];
}

/** What the ways of the targets change in the inputs of a movement. */
type IPlayed = Pick<IMovement, "stated" | "led" | "taken" | "corrections">;

type IHungWays = ReturnType<typeof hangWays>;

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
): IAutoMovieStagingResult<ILaid> {
  const { staging, schedule: { seconds } } = timed;
  const most: number = start.added.statements.filter(readsBelow).length;
  const marks: readonly number[] = [seconds[0]!, ...targets.map(({ second }) => second), seconds[1]!];
  /** The longer of both times from a second to the targets around it. No piece of a way beside it lasts longer. */
  const lengthAt = (second: number): number => Math.max(
    second - Math.max(...marks.filter((one) => one < second), -Infinity),
    Math.min(...marks.filter((one) => one > second), Infinity) - second,
  );
  const hung: IHungWays = hangWays(timed, targets, plans, passed);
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
      hung,
      laying === 0 ? "" : `/${laying}`,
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
      : { ...target, knot: { ...knot, pose, ...(knot.before && { before: lessAdded(added, knot.before, second) }) } };
  });
}

/** The pose of a target with the rates with which a way comes to it. */
function comingTo({ knot: { pose, before } }: IPosedTarget): IAutoMovieResolvedPose {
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
  hung: IHungWays,
  part: string,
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
  const indexes: ReadonlyMap<number, number> = new Map(stated.map(({ body }, index) => [body, index]));
  const targetAt: ReadonlyMap<number, IPosedTarget> = new Map(targets.map((one) => [one.second, one]));
  const led: IMovement.ILed[] = [...start.led];
  const taken: IMovement.ITaken[] = [...start.taken];
  const beyond: AutoMovieKinematicsStagingReporting.IAssumed[] = [];
  const sections: ReturnType<typeof rootSections> = rootSections(timed, true);
  /** What the bases that go on behind a second state, by that second. */
  const statedBehind: Map<number, IStated> = new Map();
  const isStatedBehind = (body: number, freedom: "root" | number, second: number): boolean => {
    let stated: IStated | undefined = statedBehind.get(second);
    if (stated === undefined) {
      stated = statedBy(staging, basesAt(staging, schedule.seconds, second).filter((number) =>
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
  // A previous solve fades to the original movement after its last knot.
  // When the next approach takes over in that tail it starts at the played
  // pose. Keep every solved knot, but do not add the old fade to the new way.
  const inherited = new Map<string, Set<"root" | number>>();
  const corrections: readonly IAutoMovieResolvedPieces[] = start.corrections.flatMap((one) => {
    const { body, interval: { start: from, end } } = one;
    const until = (freedom: "root" | number, curve: IAutoMovieStagedCurve): number => {
      const begins = startsByFreedom.get(`${body}/${freedom}`);
      if (!begins) return end;
      // A resumed root already starts at the played pose of the preceding leg.
      if (freedom === "root" && begins.includes(resumed) && resumed < end) return resumed;
      if (one.fadeFrom === undefined) return end;
      // Keep any later base key inserted between contacts as well.
      const last = Math.max(one.fadeFrom, curve.times.at(-2) ?? end);
      let cut = end;
      for (const second of begins)
        if (from < second && last <= second && second < cut) cut = second;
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
      const coordinates = one.coordinates.map((curve, i) => ends[i] === cut ? curve : null);
      const still = one.still.map((value, i) => ends[i] === cut ? value : 0);
      if (coordinates.every((curve) => curve === null) && still.every((value) => value === 0)) continue;
      parts.push(cutPieces({ ...one, coordinates, still }, { start: from, end: cut }));
    }
    return parts;
  });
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
  const bodyCount: number = staging.bodies.length;
  const { depUntil, selfJointAffectsRoot } = buildPlayDependencies(
    timed,
    sections,
  );
  /** What the last movement was played from. A way that comes out as it was there keeps its curves. */
  let played: IPlayed = before ?? start;
  let referencePieces: readonly IAutoMovieResolvedPieces[] = start.pieces;
  let referenceMade: IMadeMovement | undefined = (before ?? start).made;
  /** How many bodies have the same ways now as in an earlier movement. */
  const sameWays = (earlier: IPlayed): number =>
    stated.filter((one, index) => reuseCurves(one, earlier.stated[index]) === earlier.stated[index]).length;
  /** Play the ways as far as they are laid, or only those of some bodies. Every other one stays as it was played last. */
  const play = (needed: ReadonlySet<number> | null): IAutoMovieStagingResult<IMovement> => {
    // A way that was played before it was whole has replaced what is known of the whole one, so the
    // whole movement goes on from whichever of both has more of its bodies as they are now.
    const isBefore: boolean = needed === null && before !== undefined && sameWays(before) >= sameWays(played);
    const last: IPlayed = isBefore ? before! : played;
    const join = <One extends { readonly body: number }>(old: readonly One[], now: readonly One[]): readonly One[] =>
      needed === null ? now : [...old.filter(({ body }) => !needed.has(body)), ...now.filter(({ body }) => needed.has(body))];
    const known: Map<number, IPlayed["corrections"][number][]> = new Map();
    for (const one of last.corrections) known.set(one.body, [...known.get(one.body) ?? [], one]);
    const inputs: IPlayed = {
      stated: stated.map((one, index) =>
        needed === null || needed.has(one.body) ? reuseCurves(one, last.stated[index]) : last.stated[index]!),
      led: join(last.led, led),
      taken: join(last.taken, taken),
      corrections: join(last.corrections, corrections.map(
        (one) => known.get(one.body)?.find((other) => reuseCurves(one, other) === other) ?? one,
      )),
    };
    const answer: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
      ...start, ...inputs, made: isBefore ? before!.made : referenceMade,
    });
    if (!answer.success) return answer;
    played = inputs;
    referenceMade = answer.value.made;
    return answer;
  };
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
    const root: IApproachPlan | undefined = group.find(
      ({ freedom }) => freedom === "root",
    );
    const coordinates: readonly number[] = group.flatMap(
      ({ freedom }) => (freedom === "root" ? [] : [freedom]),
    );
    const own = root === undefined ? undefined : hung.get(root);
    const state: IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody> = stateAt(
      body,
      begin,
      stands,
      life,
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
        const valueAt = (number: number): IAutoMovieResolvedPose.IBody => comingTo(targets[number]!).bodies.find(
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
      const limits: readonly ReturnType<typeof coordinateLimits>[] = coordinates.map((one) => coordinateLimits(staging.bodies[body]!.id, rig, one));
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
            through: passed.flatMap((one, index) =>
              (one.target === target && one.statement === statement && one.second > (k === 0 ? begin : targets[all[k - 1]!.target]!.second)
                ? [{ second: one.second, pose: within(one.pose, own?.through.get(index)) }]
                : [])),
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
        const told: typeof finding = finding.kind === "missed" ? { ...finding, severity: "warning" } : finding;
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
        const own: IApproachPlan = group.find(
          (plan) => plan.freedom === freedom,
        )!;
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
            : runInto(curve, Math.max(plan.meets.at(-1)!.time.begin, targets[plan.meets.at(-2)?.target ?? -1]?.second ?? time.start), touch),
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
        led.push(
          ...sections
            .filter((one) => one.body === body && one.by === "rest")
            .map(({ interval }): IMovement.ILed => ({
              body, interval: { start: Math.max(begin, interval.start), end: Math.min(time.end, interval.end) },
              ...(own === undefined ? {} : { in: "bearer" as const }),
            }))
            .filter(({ interval }) => interval.start < interval.end || (interval.start === interval.end && life.start === life.end)),
        );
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
      if (!runs && isStatedBehind(body, freedom, plan.until)) {
        flushCoords();
        const over: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = takeOver(
          {
            timed,
            pieces: entry,
            freedom,
            second: plan.until,
            ramp: rampAt(timed, body, freedom, plan.until),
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
    const changed: boolean =
      entry !== beforeEntry ||
      led.length !== beforeLedLen ||
      taken.length !== beforeTakenLen;
    return { success: true, value: { changed, changedRoot } };
  };
  /** The ways that were laid so far, in their order. */
  const changes: { readonly body: number; readonly begin: number; readonly root: boolean }[] = [];
  /** How many of them the reference of each body has in it. */
  const known: Int32Array = new Int32Array(bodyCount);
  for (const group of grouped) {
    const first: IApproachPlan = group[0]!;
    const body: number = first.body;
    const begin: number = first.start;
    const lifeStart: number = schedule.seconds[staging.bodies[body]!.from]!;
    if (begin > lifeStart) {
      // One that hangs on a link begins where its target has it on that link, wherever the link is.
      const hasRoot: boolean = group.some((plan) => plan.freedom === "root" && !hung.has(plan));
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
      if (needsRef) {
        const deps: Float64Array = depUntil[body]!;
        const isRootAlone: boolean = !readsJoints && !selfJointAffectsRoot[body];
        const mustReplay: boolean = changes.slice(known[body]!).some((one) => {
          const limit: number = deps[one.body]!;
          return (one.root || one.body !== body || !isRootAlone) &&
            (limit === Infinity || one.begin <= Math.min(begin, limit));
        });
        if (mustReplay) {
          // Only this body is read, so nothing but what it hangs on has to be up to date.
          const needed: ReadonlySet<number> = new Set(
            Array.from(deps.keys()).filter((src) => deps[src]! > -Infinity),
          );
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
    if (done.value.changed) changes.push({ body, begin, root: done.value.changedRoot });
  }

  const all: IAutoMovieStagingResult<IMovement> = play(null);
  return all.success
    ? { success: true, value: { movement: all.value, beyond } }
    : all;

  /** The second at which a contact stops the last way of a freedom, or `null` where the way runs out by itself. */
  function touchOf({ meets }: IApproachPlan): number | null {
    const last: IApproachPlan.IMeet | undefined = meets.at(-1);
    if (last === undefined) return null;
    const { second, knot } = targets[last.target]!;
    // Only a touch gives a target two rates.
    return knot.before === undefined || (borderSpeed(staging.statements[last.statement]!, schedule.seconds, second, "left") ?? 0) === 0 ? null : second;
  }

  /** Whether the author leaves open how the last way of a freedom goes, so that nothing but its ends shapes it. */
  function isPlain({ paced, meets }: IApproachPlan): boolean {
    const { target, statement, time: { peak, share }, beside }: IApproachPlan.IMeet = meets.at(-1)!;
    return paced === null && share === PLAIN_APPROACH.pace.passes && peak === PLAIN_APPROACH.pace.peak && beside.length === 0 &&
      !passed.some((one) => one.target === target && one.statement === statement);
  }

  /** Whether a way or a mass has led a root through its places in the world up to a second. */
  function isLedInWorld(body: number, second: number): boolean {
    const last: IMovement.ILed | undefined = led.filter(({ body: other, interval: { start: from, end } }) =>
      other === body && from < second && second <= end).at(-1);
    return last !== undefined && last.in === undefined;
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
    const initialEntry: IAutoMovieResolvedPieces = start.stated[indexes.get(body)!]!;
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
    for (let coordinate: number = 0; coordinate < own.values.length; ++coordinate) {
      if (inheritedHere?.has(coordinate) || rollingOf(body, coordinate).includes(second))
        carriedCoords.push(coordinate);
    }
    let beforeBody: IAutoMovieResolvedPose.IBody | null = null;
    if ((hangs === undefined && !isPlaced && !isPreviewed) || carriedCoords.length > 0) {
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
      hangs !== undefined ? { ...own, root: hangs } : previewBody !== null ? previewBody : isPlaced ? own : beforeBody!;
    const isCaught: boolean =
      isPreviewed &&
      sections.some(
        (one) =>
          one.body === body && one.interval.end === second && one.holder === -1,
      ) &&
      sections.some(
        (one) =>
          one.body === body && one.interval.start === second && one.holder >= 0,
      );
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
    // Behind a touch it goes on as what holds it there, and not with the rate with which it came.
    const isTouched: boolean = first?.knot.before !== undefined;
    const rates: Float64Array | null =
      stands && (isTouched || !hasTargetRates)
        ? (isTouched ? posed?.rates?.slice() : undefined) ?? new Float64Array(values.length)
        : ((begun ?? own).rates?.slice() ?? null);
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

/**
 * Plans of one body with the same begin and the same targets, in order of time.
 *
 * Where a way passes poses, only what goes there by the same approach passes them with it.
 */
function groupPlans(
  plans: readonly IApproachPlan[],
  passed: readonly IPassedPose[],
): readonly (readonly IApproachPlan[])[] {
  const straighter: ReadonlySet<string> = new Set(passed.map(({ target, statement }) => `${target}:${statement}`));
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

/**
 * Sound transitive dependency table for `playMovement` during `layOnce`:
 * `depUntil[consumer][source]` is the latest mutation start time on `source` that can affect
 * `consumer` through root carrying, holder seams, rolling layers, or additions (`-Infinity` when
 * completely independent, `Infinity` for unconstrained full-horizon dependencies).
 */
function buildPlayDependencies(
  timed: ITimed,
  sections: ReturnType<typeof rootSections>,
): {
  readonly depUntil: readonly Float64Array[];
  readonly selfJointAffectsRoot: Uint8Array;
} {
  const { staging, schedule, rolling } = timed;
  const { seconds } = schedule;
  const count: number = staging.bodies.length;
  const depUntil: Float64Array[] = Array.from({ length: count }, (_, body) => {
    const row: Float64Array = new Float64Array(count).fill(-Infinity);
    row[body] = Infinity;
    return row;
  });
  const selfJointAffectsRoot: Uint8Array = new Uint8Array(count);
  if (timed.begin > 0) selfJointAffectsRoot.fill(1);

  const addEdge = (consumer: number, source: number, until: number): void => {
    if (consumer < 0 || consumer >= count || source < 0 || source >= count)
      return;
    const row: Float64Array = depUntil[consumer]!;
    if (until > row[source]!) row[source] = until;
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
      const bearer: number = holderLink(staging, consumer, sec.holder)?.body ?? -1;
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
    const followsAny: boolean = resolved.statement.follows !== undefined;
    const sources: readonly number[] = followsAny
      ? Array.from({ length: count }, (_, body) => body)
      : [
          ...targets,
          ...resolved.frames.flatMap(bodiesOfFrame),
        ];
    for (const consumer of targets) {
      selfJointAffectsRoot[consumer] = 1;
      for (let s: number = 0; s < sources.length; ++s)
        addEdge(consumer, sources[s]!, Infinity);
    }
  }

  // 4. Widest-path transitive closure so multi-hop carrier chains propagate exact time bounds.
  for (let mid: number = 0; mid < count; ++mid) {
    const midRow: Float64Array = depUntil[mid]!;
    for (let consumer: number = 0; consumer < count; ++consumer) {
      const consumerRow: Float64Array = depUntil[consumer]!;
      const toMid: number = consumerRow[mid]!;
      if (toMid === -Infinity) continue;
      for (let source: number = 0; source < count; ++source) {
        const fromMid: number = midRow[source]!;
        if (fromMid === -Infinity) continue;
        const via: number = Math.min(toMid, fromMid);
        if (via > consumerRow[source]!) consumerRow[source] = via;
      }
    }
  }
  return { depUntil, selfJointAffectsRoot };
}
