import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMoviePhysicsFlightTiming,
  type AutoMoviePhysicsFlight,
} from "@automovie/physics";

import { lineCurve } from "../curve-writing/lineCurve";
import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import { tellAt } from "../finding-placing/tellAt";
import type { IMoving } from "../frame-moving/IMoving";
import { WORLD } from "../frame-moving/WORLD";
import { frameMotion } from "../frame-moving/frameMotion";
import { readPose } from "../frame-moving/readPose";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import { carriedBy } from "../frame-owners/carriedBy";
import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMassState } from "../mass-leading/IMassState";
import { inertiaOf } from "../mass-leading/inertiaOf";
import { massAt } from "../mass-leading/massAt";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import type { IAskedDuration } from "../schedule-setting/IAskedDuration";
import { listFree } from "../schedule-setting/listFree";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IFlightAsked } from "./IFlightAsked";
import type { IKeptFinding } from "./IKeptFinding";
import type { IKeptFlight } from "./IKeptFlight";
import { findKept } from "./findKept";
import { flightsOf } from "./flightsOf";
import { influencesOnFlight } from "./influencesOnFlight";
import { inputOfFlight } from "./inputOfFlight";
import { leavingSpeed } from "./leavingSpeed";
import { prepareForces } from "./prepareForces";
import { stiffShape } from "./stiffShape";
import { tellKept } from "./tellKept";

/**
 * Bound the time of each flight whose length nobody states, by where it leads and what is stated of
 * its begin.
 *
 * Only the centre of mass of what flies is asked for, because its way does not depend on how the
 * body turns. Where a goal lifts the body above both ends of its flight, that place is the highest one:
 * it decides the time of the whole and that of the rise.
 *
 * Where nothing takes the body over, the last place at which a goal wants it in the air counts as the
 * end.
 *
 * A flight between two places that lie together tells no time, unless its speed or its height is stated.
 * Nothing is asked of it. The movement as it is known so far decides both places, so it is asked
 * again when that is known better.
 *
 * A flight whose begin, places and influences have the same values as one that is kept, or that the edition before has
 * found, is not flown again. It gets the same time and tells the same findings.
 *
 * @param pieces The movement as far as it is known.
 * @param step Number of the step in which the asked flights end, or `null` for all flights.
 * @param kept The flights that were timed before, by default those of all legs. Those that are timed now are added.
 */
export function timeFlights(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  step: number | null = null,
  kept: IKeptFlight[] = timed.passes.flights?.timed ?? [],
): IAutoMovieStagingResult<readonly IAskedDuration[], readonly IAskedDuration[]> {
  const { passes, staging, reads, steps, schedule: { seconds } } = timed;
  const free: ReadonlySet<number> = listFree(staging);
  if (free.size === 0) return { success: true, value: [] };
  const { gravity, tolerance } = staging.staging;
  const findings: IPasses.IFinding[] = [];
  const collect = (finding: IPasses.IFinding): void => {
    findings.push(finding);
  };
  const sections: readonly IRootSection[] = rootSections(timed, true);
  const weight: number = AutoMovieGeometryVector3.length(gravity);
  const heightOf = (one: IAutoMovieVector3): number => (weight === 0
    ? 0
    : -AutoMovieGeometryVector3.dot(one, gravity) / weight);
  const answer: IAskedDuration[] = flightsOf(timed, sections).filter(isAsked).flatMap(
    timeFlight,
  );
  return answerWith(answer, findings);

  function isAsked({ body, interval: { end } }: IFlightAsked): boolean {
    return step === null ||
      steps[step]!.stretches.some((one) => one.body === body && seconds[one.from]! < end && end <= seconds[one.to]!);
  }

  function timeFlight(flight: IFlightAsked): readonly IAskedDuration[] {
    const { body, from, interval: { start } } = flight;
    const { rig, from: born } = staging.bodies[body]!;
    const tell: IPasses["tell"] = tellAt({ tell: collect }, ["bodies", body]);
    const heard: ITimed = { ...timed, passes: { ...passes, tell } };
    const arrives: IArrived | null = arrivalOf(flight);
    if (arrives === null) return [];
    const to: number = arrives.moment;
    const end: number = seconds[to]!;
    const movable = start < end && (free.has(from) || free.has(to));
    if (!movable) return [];

    /** Take an answer, or tell why there is none. */
    const take = <Value>(
      result: IAutoMovieStagingResult<Value>,
    ): Value | null => {
      if (result.success) return result.value;
      result.errors.forEach(tell);
      return null;
    };
    const isThere = (one: number, second: number): boolean => seconds[staging.bodies[one]!.from]! <= second &&
      second <= seconds[staging.bodies[one]!.to]!;
    const carried: readonly number[] = carriedBy(timed, [body], flight.phase).filter(
      (one) => isThere(one, start) && isThere(one, end),
    );
    /** Where the mass is and how it moves, with all bodies of which something is known at both ends. */
    const reach = (
      second: number,
      side: AutoMovieCompilerSide,
      bodies: readonly number[],
    ): IReached | null => {
      const pose: IAutoMovieResolvedPose | null = take(
        readPose({ passes, staging, pieces, bodies, second, side }),
      );
      if (pose === null || pose.bodies.length < bodies.length) return null;
      const mass = take(
        massAt(passes, staging, pose, bodies, "centre"),
      );
      return mass === null
        ? null
        : {
            pose,
            root: pose.bodies.find((one) => one.body === body)!.root,
            mass,
          };
    };
    const sides: readonly [AutoMovieCompilerSide, AutoMovieCompilerSide] = [
      seconds[born] === start ? "right" : "left",
      arrives.isTaken ? "right" : "left",
    ];
    const group: readonly number[] = [body, ...carried];
    const begunGroup: IReached | null = reach(start, sides[0], group);
    const endedGroup: IReached | null =
      begunGroup === null ? null : reach(end, sides[1], group);
    const useGroup: boolean = begunGroup !== null && endedGroup !== null;
    const own: readonly number[] = useGroup ? group : [body];
    const begun: IReached | null = useGroup
      ? begunGroup
      : carried.length === 0
        ? begunGroup
        : reach(start, sides[0], own);
    const ended: IReached | null = useGroup
      ? endedGroup
      : begun === null
        ? null
        : carried.length === 0
          ? endedGroup
          : reach(end, sides[1], own);
    // Nothing tells yet where it is, which another part tells when it stays so.
    if (begun === null || ended === null) return [];

    const [first, last]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
      begun.mass.centre,
      ended.mass.centre,
    ];
    const leaving = take(leavingSpeed(heard, pieces, flight, first));
    if (leaving === null) return [];
    const top: { readonly statement: number; readonly moment: number; readonly above: number } | null =
      leaving.linear === null
        ? highestOf(
            { body, interval: { start, end } },
            reachIn,
            heightOf(first),
            heightOf(last),
          )
        : null;
    if (
      leaving.linear === null &&
      top === null &&
      AutoMovieGeometryVector3.distance(first, last) <= tolerance.distance
    )
      return [];

    const speed: IAutoMovieVector3 | null = arrives.in === null
      ? WORLD.velocity.linear
      : take(speedAt(heard, arrives.in, end, sides[1], last));
    if (speed === null) return [];
    // The holder is taken to go on evenly, before and behind the second at which it stands there now.
    const goes = (seconds: number): readonly number[] => {
      const { x, y, z } = AutoMovieGeometryVector3.addScaled(
        last,
        speed,
        seconds,
      );
      return [x, y, z];
    };
    // A revised landing may lie anywhere in the staging, beyond the initial estimate.
    const until: number = Math.max(end, seconds[1]!);
    const wishes: readonly IWish[] = [
      ...(top === null ? [] : [{ type: "height" as const, statement: top.statement, above: top.above }]),
      {
        type: "place",
        statement: arrives.statement,
        second: null,
        at: lineCurve(
          "place",
          start,
          until,
          goes(start - end),
          goes(until - end),
        ),
      },
    ];
    // Physics reads the frames while it prepares the influences and flies, so a doubt about one is kept with these.
    let found: IKeptFinding[] = [];
    const written: ReturnType<typeof influencesOnFlight> = influencesOnFlight({
      timed: heard,
      pieces,
      flight,
      root: begun.root,
      centre: first,
      carried: own.slice(1),
      doubt: (number, finding) => found.push({ statement: input.statements.indexOf(number), finding }),
      tell,
    });
    const inertia: IAutoMovieStagingResult<Float64Array | null> = written === null
      ? { success: true, value: null }
      : inertiaOf(passes, staging, begun.pose, body);
    const asked: Omit<AutoMoviePhysicsFlightTiming.IProps, "outside"> = {
      body: {
        body,
        mass: begun.mass.mass,
        shape: [stiffShape(start, inertia.success ? inertia.value : null)],
        solids: [],
      },
      gravity,
      tolerance,
      start: {
        place: first,
        attitude: begun.root.rotation,
        velocity: leaving.linear,
        turning: leaving.angular,
      },
      wishes,
      begins: start,
    };
    const input: IKeptFlight["input"] = inputOfFlight(staging.bodies[body]!.id, asked, written);
    let flown: IKeptFlight | undefined = findKept(kept, passes.flights?.before?.timed, input);
    if (flown === undefined) {
      const prepared: IKeptFinding[] = found;
      const outside: ReturnType<typeof prepareForces> | null = written === null
        ? null
        : prepareForces(written, (finding) => prepared.push({ statement: null, finding }));
      const during: IKeptFinding[] = [];
      found = during;
      const timing = AutoMoviePhysicsFlightTiming.time({ ...asked, outside });
      for (const finding of findingsOf(timing)) during.push({ statement: null, finding });
      flown = { input, time: timing.value, prepared, flown: during };
      kept.push(flown);
    }
    const place: IPasses.IFinding["segments"] = ["bodies", body];
    tellKept(staging, input, flown.prepared, place, tell);
    take(inertia);
    tellKept(staging, input, flown.flown, place, tell);
    const { least, most, prefers } = flown.time;
    const timedFlight = prefers > 0 && prefers < Infinity;
    if (!timedFlight) return [];
    const bound = { from, statement: null, limit: null };
    return [
      { bound: { ...bound, to, least, most, prefers }, statement: arrives.statement },
      ...(top === null || (!free.has(from) && !free.has(top.moment))
        ? []
        : [
            {
              bound: { ...bound, to: top.moment, least: 0, most: Infinity, prefers: Math.sqrt((2 * top.above) / weight) },
              statement: top.statement,
            },
          ]),
    ];

    /** The height of the mass at a second in the air, or `null` when nothing tells it. */
    function reachIn(second: number): number | null {
      const one: IReached | null = reach(second, "left", own);
      return one === null ? null : heightOf(one.mass.centre);
    }

    /** What tells where the flight ends, or `null` when only the flight itself does. */
    function arrivalOf(asked: IFlightAsked): IArrived | null {
      const taken = { moment: asked.to, isTaken: true };
      const next: IRootSection | undefined = sections.find(
        (one) => one.body === asked.body && one.interval.start === asked.interval.end,
      );
      if (next !== undefined && next.by === "base")
        return { ...taken, statement: -1, in: null };
      if (next !== undefined && typeof next.by === "object")
        return { ...taken, statement: next.by.way.statement, in: next.by.way.in };
      if (next !== undefined && typeof next.by === "number")
        return { ...taken, statement: next.by, in: otherOf(staging.statements[next.by]!, asked.body) };
      // A thing without joints lies where its flight has brought it, whatever it lies on.
      const isJointed: boolean = rig.links.some(({ count }) => count > 0);
      let latest: number | undefined;
      let last = asked.interval.start;
      for (const number of reads.bodies[asked.body]!.root) {
        const { statement: { type } } = staging.statements[number]!;
        if (type !== "goal" && (type !== "relation" || !isJointed)) continue;
        const { start: begins, end: ends } = statementInterval(
          staging,
          seconds,
          number,
        );
        const inFlight = begins > asked.interval.start && begins <= asked.interval.end &&
          begins >= last && (type === "goal" || ends >= asked.interval.end);
        if (!inFlight) continue;
        if (
          latest !== undefined &&
          begins === last &&
          rankOf(number) >= rankOf(latest)
        )
          continue;
        if (!mayMove(number, asked.body)) continue;
        latest = number;
        last = begins;
      }
      if (latest === undefined) return null;
      const isLast: boolean = last === asked.interval.end;
      return {
        moment: isLast ? asked.to : staging.statements[latest]!.from,
        isTaken: isLast && next !== undefined,
        statement: latest,
        in: otherOf(staging.statements[latest]!, asked.body),
      };
    }
  }

  /** The goal in the air that lifts the mass above both ends of the flight, if there is one. */
  function highestOf(
    { body, interval }: Pick<IFlightAsked, "body" | "interval">,
    read: (second: number) => number | null,
    begins: number,
    ends: number,
  ): { readonly statement: number; readonly moment: number; readonly above: number } | null {
    if (weight === 0) return null;
    let best: { readonly statement: number; readonly moment: number; readonly above: number } | null = null;
    for (const statement of reads.bodies[body]!.root) {
      const { statement: { type }, from, to } = staging.statements[statement]!;
      if (type !== "goal" || !mayMove(statement, body)) continue;
      for (const moment of new Set([from, to])) {
        const second: number = seconds[moment]!;
        const inside = interval.start < second && second < interval.end;
        if (!inside) continue;
        const height: number | null = read(second);
        if (height !== null && height > Math.max(begins, ends) + tolerance.distance &&
          height - begins > (best?.above ?? 0))
          best = { statement, moment, above: height - begins };
      }
    }
    return best;
  }

  /** Metres per second with which a point moves that goes along with a frame. */
  function speedAt(
    heard: ITimed,
    frame: IAutoMovieResolvedFrame,
    second: number,
    side: AutoMovieCompilerSide,
    point: IAutoMovieVector3,
  ): IAutoMovieStagingResult<IAutoMovieVector3> {
    const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      heard,
      pieces,
      [frame],
      second,
      side,
    );
    if (!read.success) return read;
    const { at, velocity }: IMoving = read.value[0]!;
    return {
      success: true,
      value: speedOfPoint(
        velocity,
        AutoMovieGeometryVector3.subtract(point, at.position),
      ),
    };
  }

  /** Whether a statement moves the root of a body for itself. */
  function mayMove(statement: number, body: number): boolean {
    return reads.statements[statement]!.may.some(
      (one) => one.body === body && one.root,
    );
  }

  function rankOf(statement: number): number {
    return staging.statements[statement]!.rank ?? Infinity;
  }
}

type IWish = AutoMoviePhysicsFlight.IWish;

/** The last place of a flight that something else than the flight tells. */
interface IArrived {
  /** Number of its moment. */
  readonly moment: number;

  /** Whether something else leads the body from there on. */
  readonly isTaken: boolean;

  /** Number of the statement that asks for the place, or -1. */
  readonly statement: number;

  /** The frame with which the place moves, or `null` when it stands. */
  readonly in: IAutoMovieResolvedFrame | null;
}

/** The mass of what flies at one second. */
interface IReached {
  readonly pose: IAutoMovieResolvedPose;
  readonly root: IAutoMovieResolvedPose.IBody["root"];
  readonly mass: Pick<IMassState, "mass" | "centre">;
}

/** The frame of a statement that is none of a body, or `null` when it has none. */
function otherOf(
  { frames }: IAutoMovieResolvedStatement,
  body: number,
): IAutoMovieResolvedFrame | null {
  return frames.slice(0, 2).find((frame) => !ownersOfFrame(frame).includes(body)) ??
    null;
}
