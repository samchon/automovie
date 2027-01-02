import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsFlight } from "@automovie/physics";

import { holdsPlace } from "../contact-resting/holdsPlace";
import { meetByRoot } from "../contact-resting/meetByRoot";
import { placeOfHold } from "../contact-resting/placeOfHold";
import { standCurve } from "../curve-writing/standCurve";
import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { readPose } from "../frame-moving/readPose";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMassState } from "../mass-leading/IMassState";
import { inertiaOf } from "../mass-leading/inertiaOf";
import { massAt } from "../mass-leading/massAt";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import type { IFlightAsked } from "./IFlightAsked";
import type { IKeptDeparture } from "./IKeptDeparture";
import type { IKeptFinding } from "./IKeptFinding";
import { findKept } from "./findKept";
import { flightsOf } from "./flightsOf";
import { influencesOnFlight } from "./influencesOnFlight";
import { inputOfFlight } from "./inputOfFlight";
import { leavingSpeed } from "./leavingSpeed";
import { prepareForces } from "./prepareForces";
import { stiffShape } from "./stiffShape";
import { tellKept } from "./tellKept";
import { turnsOfFlight } from "./turnsOfFlight";

/**
 * Tell how a body that nothing leads leaves a second at which it is struck, or answer `null` when no
 * statement says so.
 *
 * A stated speed counts first. Without one the goals that it has on its way decide: the speed is that
 * of the slowest flight which does them. Where a goal turns it as a whole, the turning follows too.
 *
 * A goal for the root or the mass says itself where the body has to be. The movement may miss it by what
 * this speed still lacks, so its place there tells nothing. Any other goal is met by joints as well, and
 * the first way of the body already leads through it, so that place is read from there.
 *
 * Several questions of one leg look at the same departure, and an edit may leave it as it was. One under influences
 * whose begin, goals and influences have the same values as one that the leg or the edition before has found is not
 * flown again, and tells the same findings.
 *
 * @param pieces The movement in which the body has at least its first way.
 * @param statement Number of the statement that strikes it. Its findings stand there.
 */
export function departureOf(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  statement: number,
  second: number,
): IAutoMovieStagingResult<IDeparture | null, IDeparture | null> {
  const { passes, staging, reads, schedule: { seconds } } = timed;
  const { gravity, tolerance } = staging.staging;
  const sections: readonly IRootSection[] = rootSections(timed, true);
  const whole: IFlightAsked | undefined = flightsOf(
    timed,
    sections,
    new Set([body]),
  ).find(
    (one) => one.body === body && one.interval.start <= second && second < one.interval.end,
  );
  if (whole === undefined) return { success: true, value: null };
  const { from } = staging.bodies[body]!;
  const resolvedStatement = staging.statements[statement]!;
  const flightFrom: number =
    seconds[resolvedStatement.to] === second
      ? resolvedStatement.to
      : resolvedStatement.from;
  const flight: IFlightAsked = {
    ...whole,
    from: flightFrom,
    interval: { start: second, end: whole.interval.end },
  };
  const findings: IPasses.IFinding[] = [];
  const tell = (finding: IPasses.IFinding): void => {
    findings.push(placeFinding(staging, statement, finding));
  };
  const heard: ITimed = { ...timed, passes: { ...passes, tell } };

  const begun: IAutoMovieStagingResult<IReached | null> = reach(
    second,
    seconds[from] === second ? "right" : "left",
  );
  if (!begun.success) return begun;
  if (begun.value === null) return { success: true, value: null };
  const { pose, root, turning, mass: before } = begun.value;
  const stated: ReturnType<typeof leavingSpeed> = leavingSpeed(
    heard,
    pieces,
    flight,
    before.centre,
  );
  if (!stated.success) return stated;

  const goals: readonly number[] = goalsBehind();
  if (stated.value.linear !== null) {
    if (goals.length > 0)
      tell(stagingFinding({
        kind: "conflict",
        segments: [],
        value: staging.bodies[body]!.id,
        expected: "One statement that tells how a struck body leaves",
        reason: `The speed of ${staging.bodies[body]!.id} at ${second} s is stated, and a goal behind that second asks for another way. The stated speed counts.`,
        fix: "Leave out the speed, or the goal that it does not reach.",
      }));
    return answerWith(
      {
        before,
        turning,
        ...stated.value,
        linear: stated.value.linear,
        speedTolerance: stated.value.speedTolerance ?? 0,
        turnTolerance: stated.value.turnTolerance ?? 0,
      },
      findings,
    );
  }
  const wishes: AutoMoviePhysicsFlight.IWish[] = [];
  let isTurned: boolean = false;
  let last: number = second;
  for (const goal of goals) {
    const at: number = seconds[staging.statements[goal]!.from]!;
    const there: IAutoMovieStagingResult<IReached | null> = reach(
      at,
      "left",
      staging.statements[goal]!,
    );
    if (!there.success) return there;
    if (there.value === null) continue;
    wishes.push(placeWish(goal, at, there.value.mass.centre));
    last = Math.max(last, at);
    if (!turnsWhole(goal)) continue;
    const turns: ReturnType<typeof turnsOfFlight> = turnsOfFlight(
      heard,
      { pieces },
      body,
      { start: second, end: at },
    );
    findingsOf(turns).forEach(tell);
    const { x, y, z, w } = there.value.root.rotation;
    wishes.push({
      type: "attitude",
      statement: goal,
      second: at,
      at: standCurve("attitude", [x, y, z, w], { start: at, end: at }),
      turns: turns.success ? turns.value : null,
    });
    isTurned = true;
  }
  // What takes the body over behind its flight tells a place as well.
  const next: IRootSection | undefined = sections.find(
    (one) =>
      one.body === body &&
      one.interval.start === flight.interval.end &&
      (one.by !== "rest" ||
        (one.holder >= 0 && holdsPlace(staging, body, one.holder))),
  );
  if (next !== undefined && last < flight.interval.end) {
    if (next.by !== "rest") {
      const there: IAutoMovieStagingResult<IReached | null> = reach(
        flight.interval.end,
        "right",
      );
      if (!there.success) return there;
      if (there.value !== null) {
        wishes.push(
          placeWish(
            typeof next.by === "number" ? next.by : -1,
            flight.interval.end,
            there.value.mass.centre,
          ),
        );
        last = flight.interval.end;
      }
    } else if (next.holder >= 0) {
      const targetPlace: IAutoMovieStagingResult<IAutoMovieVector3 | null> = placeOfHold(
        timed,
        pieces,
        body,
        next.holder,
        flight.interval.end,
        second,
      );
      if (!targetPlace.success) return targetPlace;
      if (targetPlace.value !== null) {
        wishes.push(
          placeWish(next.holder, flight.interval.end, targetPlace.value),
        );
        last = flight.interval.end;
      }
    }
  }
  if (wishes.length === 0) {
    const { angular, turnTolerance } = stated.value;
    if (angular === null) return answerWith(null, findings);
    // A release continues at its incoming speed. A strike may still change it.
    return answerWith(
      {
        before,
        turning,
        ...(stated.value.turnGoal !== undefined && { turnGoal: stated.value.turnGoal }),
        linear: before.velocity,
        speedTolerance: null,
        angular,
        turnTolerance: turnTolerance ?? 0,
      },
      findings,
    );
  }

  // Physics reads the frames while it prepares the influences and flies, so a doubt about one is kept with these.
  let found: IKeptFinding[] = [];
  const written: ReturnType<typeof influencesOnFlight> = influencesOnFlight({
    timed: heard,
    pieces,
    flight,
    root,
    centre: before.centre,
    carried: [],
    end: last,
    turns: isTurned || stated.value.angular !== null,
    mass: before.mass,
    doubt: (number, finding) => found.push({ statement: input.statements.indexOf(number), finding }),
    tell,
  });
  const inertia: IAutoMovieStagingResult<Float64Array | null> = written === null
    ? { success: true, value: null }
    : inertiaOf(passes, staging, pose, body);
  const asked: Omit<AutoMoviePhysicsFlight.IProps, "outside"> = {
    body: {
      body,
      mass: before.mass,
      shape: [stiffShape(second, inertia.value)],
      solids: [],
    },
    gravity,
    tolerance,
    interval: { start: second, end: last },
    start: {
      place: before.centre,
      attitude: root.rotation,
      velocity: null,
      turning: stated.value.angular,
    },
    wishes,
    solids: [],
  };
  const input: IKeptDeparture["input"] = inputOfFlight(staging.bodies[body]!.id, asked, written);
  const fly = (outside: AutoMoviePhysicsFlight.IProps["outside"]): Pick<IKeptDeparture, "start" | "flown"> => {
    const during: IKeptFinding[] = [];
    found = during;
    const answer: ReturnType<IPasses["fly"]> = passes.fly(
      `${staging.staging.id}/${staging.bodies[body]!.id}/${second}/leaves`,
      { ...asked, outside },
    );
    for (const finding of findingsOf(answer)) during.push({ statement: null, finding });
    return { start: answer.value ? answer.value.start : null, flown: during };
  };
  const leave = (): Pick<IKeptDeparture, "start" | "prepared" | "flown"> => {
    // Under its weight alone the flight has a record of its own.
    if (written === null) return { prepared: [], ...fly(null) };
    const departures: IKeptDeparture[] = passes.flights?.departures ?? [];
    const kept: IKeptDeparture | undefined = findKept(departures, passes.flights?.before?.departures, input);
    if (kept !== undefined) return kept;
    const prepared: IKeptFinding[] = found;
    const outside = prepareForces(written, (finding) => prepared.push({ statement: null, finding }));
    const made: IKeptDeparture = { input, prepared, ...fly(outside) };
    departures.push(made);
    return made;
  };
  const flown: ReturnType<typeof leave> = leave();
  tellKept(staging, input, flown.prepared, ["bodies", body], tell);
  findingsOf(inertia).forEach(tell);
  tellKept(staging, input, flown.flown, [], tell);
  if (flown.start === null) return answerWith(null, findings);
  const { linear, angular } = flown.start;
  return answerWith(
    {
      before,
      turning,
      linear,
      ...(stated.value.turnGoal !== undefined && { turnGoal: stated.value.turnGoal }),
      angular: stated.value.angular ?? (isTurned ? angular : null),
      // A velocity difference accumulates for the whole flight to its last target.
      speedTolerance: tolerance.distance / (last - second),
      turnTolerance: stated.value.turnTolerance ?? tolerance.angle / (last - second),
    },
    findings,
  );

  /** @param wish A goal that has the body there. Without one it is where the movement has it. */
  function reach(
    at: number,
    side: "left" | "right",
    wish?: IAutoMovieResolvedStatement,
  ): IAutoMovieStagingResult<IReached | null> {
    const isMet: boolean = wish !== undefined && placesRoot(wish);
    let pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: isMet ? staging.bodies.keys() : [body],
      second: at,
      side,
    });
    if (pose.success && isMet)
      pose = meetByRoot(heard, pieces, pose.value, at, wish!, body);
    if (!pose.success) return pose;
    const own: IAutoMovieResolvedPose.IBody | undefined = pose.value.bodies.find(
      (one) => one.body === body,
    );
    if (own === undefined) return { success: true, value: null };
    const mass: IAutoMovieStagingResult<IMassState> = massAt(
      passes,
      staging,
      pose.value,
      [body],
    );
    return mass.success
      ? {
          success: true,
          value: {
            pose: pose.value,
            root: own.root,
            turning: own.velocity!.angular,
            mass: mass.value,
          },
        }
      : mass;
  }

  /** The goals on the way of the body, one for each second and the strongest one of these. */
  function goalsBehind(): readonly number[] {
    const own: Map<number, number> = new Map();
    for (const number of reads.bodies[body]!.root) {
      const { statement: goal, from: moment, rank } = staging.statements[number]!;
      const at: number = seconds[moment]!;
      if (
        goal.type !== "goal" ||
        goal.aim.type !== "frame" ||
        at <= second ||
        at > flight.interval.end
      )
        continue;
      const { hold = {} } = goal.aim;
      if (
        (["x", "y", "z"] as const).every((name) => hold[name]?.type === "open")
      )
        continue;
      if (
        !reads.statements[number]!.may.some((one) => one.body === body && one.root)
      )
        continue;
      const known: number | undefined = own.get(at);
      if (
        known === undefined ||
        (rank ??
        Infinity) < (staging.statements[known]!.rank ??
        Infinity)
      )
        own.set(at, number);
    }
    return [...own].sort(([a], [b]) => a - b).map(([, number]) => number);
  }

  /** Whether a goal says itself where the root or the mass of the body is, without what the joints do. */
  function placesRoot(
    { frames: [target, own] }: IAutoMovieResolvedStatement,
  ): boolean {
    return !bodiesOfFrame(target!).includes(body) && (own!.type === "fixed"
      ? own!.body === body && own!.link === 0
      : own!.type === "derived" && own!.rule.type === "mass" && own!.bodies.length === 1 && own!.bodies[0] === body);
  }

  function turnsWhole(goal: number): boolean {
    const { statement: one } = staging.statements[goal]!;
    if (one.type !== "goal" || one.aim.type !== "frame") return false;
    const { hold = {} } = one.aim;
    return (["turnX", "turnY", "turnZ"] as const).every(
      (name) => hold[name]?.type !== "open" && hold[name]?.type !== "bounded",
    );
  }
}

/** How a body leaves what has met it. */
interface IDeparture {
  /** The goals that state each component, absent for a start or a later destination. */
  readonly travelGoal?: number;
  readonly turnGoal?: number;

  /** Its mass before the touch. */
  readonly before: IMassState;

  /** Its turning speed before, degrees per second. */
  readonly turning: IAutoMovieVector3;

  /** Speed of its centre of mass afterwards, metres per second. */
  readonly linear: IAutoMovieVector3;

  /** Greatest speed error in metres per second, or null if only the turning is stated. */
  readonly speedTolerance: number | null;

  /** Its turning speed afterwards, degrees per second, or `null` when nothing states it. */
  readonly angular: IAutoMovieVector3 | null;

  /** Greatest error of the turning speed in degrees per second. A prescribed initial state is exact. */
  readonly turnTolerance: number;
}

/** A body at one second. */
interface IReached {
  readonly pose: IAutoMovieResolvedPose;
  readonly root: IAutoMovieResolvedPose.IBody["root"];
  readonly turning: IAutoMovieVector3;
  readonly mass: IMassState;
}

function placeWish(
  statement: number,
  second: number,
  { x, y, z }: IAutoMovieVector3,
): AutoMoviePhysicsFlight.IWish {
  return {
    type: "place",
    statement,
    second,
    at: standCurve("place", [x, y, z], { start: second, end: second }),
  };
}
