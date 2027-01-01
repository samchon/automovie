import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagedLoose,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMoviePhysicsLooseHanding,
  type AutoMoviePhysicsLooseSimulation,
} from "@automovie/physics";

import { holdOf } from "../contact-resting/holdOf";
import { joinKnots } from "../curve-writing/joinKnots";
import { standCurve } from "../curve-writing/standCurve";
import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { movesFrame } from "../frame-owners/movesFrame";
import { movesIn } from "../frame-owners/movesIn";
import { releaseJoints } from "../joint-keeping/releaseJoints";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { groupsOfMass } from "../mass-leading/groupsOfMass";
import { massesOfFrame } from "../mass-leading/massesOfFrame";
import { readLaws } from "../outside-influence/readLaws";
import { joinCoordinates } from "../piece-joining/joinCoordinates";
import { layRuns } from "../piece-joining/layRuns";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import { statementInterval } from "../schedule-setting/statementInterval";
import { declareRigs } from "../staging-opening/declareRigs";
import { handedState } from "../staging-opening/handedState";
import { addressKey } from "../staging-reading/addressKey";
import type { ILooseRequest } from "./ILooseRequest";
import type { ILooseRun } from "./ILooseRun";
import { beginStates } from "./beginStates";
import { changesOfLoose } from "./changesOfLoose";
import { contactsOfLoose } from "./contactsOfLoose";
import { drivesOfLoose } from "./drivesOfLoose";
import { endsOfLoose } from "./endsOfLoose";
import { expressRunRoots } from "./expressRunRoots";
import { fittedSupports } from "./fittedSupports";
import { holdsOfLoose } from "./holdsOfLoose";
import { ledOfLoose } from "./ledOfLoose";
import { locksOfLoose } from "./locksOfLoose";
import { loopsOpened } from "./loopsOpened";
import { looseCoordinates } from "./looseCoordinates";
import { movesOfLoose } from "./movesOfLoose";
import { placeBegun } from "./placeBegun";
import { releaseWindows } from "./releaseWindows";
import { simulatedFrom } from "./simulatedFrom";
import { strandsOfLoose } from "./strandsOfLoose";

type IContact = AutoMoviePhysicsLooseSimulation.IContact;
type IPart = AutoMoviePhysicsLooseSimulation.IPart;
type IProps = AutoMoviePhysicsLooseSimulation.IProps;
type IState = AutoMoviePhysicsLooseSimulation.IState;

/** Seconds that are run in a staging without a length. Only their begin is kept. */
const FRAME_LENGTH: number = 1 / 60;

/**
 * Run the loose things of one request up to a second.
 *
 * It is cut only where something comes free, where something is led again, where a
 * relation begins that keeps a place, where a common mass that holds something
 * gets other bodies, and where something first needs forces. These follow from the whole life of the request and never from
 * the asked seconds, so a run in several parts gives what one gives.
 *
 * As long as nothing needs forces, by `simulatedFrom`, the parts only follow by their lag. That takes one pass for each
 * sixtieth of a second and no simulation. The simulation then goes on from where they are and how they move.
 *
 * A part begins in the shape in which its rig lays it, at what holds it. Everything comes to rest before the
 * first second only where a body asks for it, unless something is on its way then: a free body, a loose joint that
 * its body starts beside its rest, joints that a change releases, or a loose part that goes on from an earlier motion.
 *
 * @param movement The movement. What leads the request is finished in it up to `until`.
 * @param until Second at which the run ends, if the request does not end before.
 * @param before The run that ends where this one begins, or `null` at the begin of the request.
 * @param behind What let `before` end, in a name that other seconds leave as it is. Runs of one request
 *   that share it share a record too, which costs time and changes no answer.
 * @param from Start of the leg, or of an earlier run that survived a decision and is now cut.
 */
export function simulateLoose(
  timed: ITimed,
  movement: Pick<IMovement, "pieces"> & Partial<Pick<IMovement, "runs">>,
  request: ILooseRequest,
  until: number,
  before: ILooseRun | null,
  behind: string = "",
  from: number = timed.schedule.seconds[timed.begin]!,
): IAutoMovieStagingResult<ILooseRun, ILooseRun> {
  // Supports can survive several solver calls, including stages that skip them.
  const releases: (() => void)[] | undefined = timed.passes.reserve ? [] : undefined;
  try {
    return runLoose(timed, movement, request, until, before, behind, from, releases);
  } finally {
    if (releases) for (const release of releases) release();
  }
}

function runLoose(
  timed: ITimed,
  { pieces, runs = [] }: Pick<IMovement, "pieces"> & Partial<Pick<IMovement, "runs">>,
  request: ILooseRequest,
  until: number,
  before: ILooseRun | null,
  behind: string,
  from: number,
  releases: (() => void)[] | undefined,
): IAutoMovieStagingResult<ILooseRun, ILooseRun> {
  const { schedule: { seconds } } = timed;
  // A run follows the ties of a rig by itself, whatever the leg is that it crosses.
  const staging: ITimed["staging"] = declareRigs(timed);
  const { gravity, tolerance } = staging.staging;
  const findings: IPasses.IFinding[] = [];
  const tell = (finding: IPasses.IFinding): void => {
    findings.push(finding);
  };
  const passes: IPasses = { ...timed.passes, tell };
  const life: IAutoMovieMotionInterval = {
    start: seconds[request.from]!,
    end: seconds[request.to]!,
  };
  const isStill: boolean = life.start === life.end;
  const forced: number = request.forced ?? simulatedFrom(timed, request.members);
  // Retiming a release can put it before the cut. Without an earlier run, take the
  // state at the handoff instead of simulating over the finished leg.
  const begin: number = before?.interval.end ?? Math.max(life.start, from);
  const interval: IAutoMovieMotionInterval = {
    start: begin,
    end: Math.max(begin, Math.min(until, life.end)),
  };

  const moved: IAutoMovieResolvedPieces[] = [];
  const stored: Map<number, IAutoMovieStagedLoose[]> = new Map();
  const simulated: ILooseRun.ISimulated[] = [];
  const allLoads: ILooseRun["loads"][number][] = [];
  const allEvents: ILooseRun["events"][number][] = [];
  const allOpened: NonNullable<ILooseRun["opened"]>[number][] = [];
  const allParted: Set<string> = new Set(before?.parted ?? []);
  const supports = request.members.some(({ part }) => staging.bodies[part.body]!.fittings?.length)
    ? fittedSupports(timed, pieces, request.members, interval, tell, releases)
    : [];
  let endStates: ILooseRun["end"] = before?.end ?? [];
  let fits: string = before?.fits ?? "";
  let releasedSupportAt = before?.releasedSupportAt;
  let kept: ILooseRun["kept"] = before?.kept ?? [];
  const borders: readonly number[] = isStill
    ? [life.start, life.end]
    : secondsWithin(life, [
        ...bordersOf(timed, request),
        forced,
        ...releaseWindows(timed, request.members, life).slice(1).map((
          { start },
        ) => start),
      ]);
  for (const [index, end] of borders.slice(1).entries()) {
    const stage: IAutoMovieMotionInterval = { start: borders[index]!, end };
    if (
      !isStill &&
      (stage.end <= interval.start ||
      interval.end <= stage.start)
    )
      continue;
    const members: readonly ILooseRequest.IMember[] = request.members.filter(
      ({ from, to }) => seconds[from]! <= stage.start && stage.end <= seconds[to]!,
    );
    if (members.length === 0) continue;
    const lags: boolean = stage.start < forced;
    const heard: ITimed = {
      ...timed,
      passes,
      staging: releaseJoints(staging, members),
    };
    const { bodies: rigs } = heard.staging;
    const asked: IAutoMovieMotionInterval = isStill
      ? { start: stage.start, end: stage.start + FRAME_LENGTH }
      : {
          start: Math.max(stage.start, interval.start),
          end: Math.min(stage.end, interval.end),
        };

    const moves: (part: IPart) => boolean = movesIn(staging, members);
    const freeSet: Set<number> = new Set();
    for (const { part } of members)
      if (part.loose === null) freeSet.add(part.body);
    const own: readonly number[] = [...new Set(members.map(({ part }) => part.body))].sort(
      (a, b) => a - b,
    );
    const leaders: readonly number[] = [...new Set([...request.leaders, ...request.members.map((
      { part },
    ) => part.body)])]
      .filter((body) => !freeSet.has(body))
      .sort((a, b) => a - b);
    const leading: ReturnType<typeof ledOfLoose> = ledOfLoose({
      timed: heard,
      pieces,
      bodies: leaders,
      interval: stage,
      moves,
      tell,
    });
    const ledByBody: Map<number, Set<number>> = new Map();
    for (const one of leading.led) {
      let links = ledByBody.get(one.body);
      if (links === undefined) {
        links = new Set();
        ledByBody.set(one.body, links);
      }
      links.add(one.link);
    }
    const bodies: readonly AutoMoviePhysicsLooseSimulation.IBody[] = own.flatMap((
      body,
    ) => {
      const isFree: boolean = freeSet.has(body);
      const led: IAutoMovieResolvedPieces | undefined = leading.pieces.get(body);
      // The curves of its body could not be read, which is told.
      if (!isFree && led === undefined) return [];
      const loose: readonly number[] = members.flatMap(({ part }) => (part.body === body && part.loose !== null ? [part.loose] : []));
      const moves = movesOfLoose({ timed: heard, pieces, body, members, interval: stage, tell });
      const curves: IAutoMovieResolvedPieces = isFree
        ? { body, interval: stage, holder: -1, place: null, attitude: null, ...joinCoordinates(heard, pieces, body, stage) }
        : led!;
      return [{ body, rig: rigs[body]!.rig, loose, pieces: curves, shape: [], moves }];
    });
    if (bodies.length === 0) continue;

    const known: readonly IState[] = endStates.filter(({ part }) =>
      members.some(
        (one) =>
          one.part.body === part.body &&
          one.part.loose === part.loose &&
          // Joints that are released now are not those of the time before.
          (one.joints === undefined || seconds[one.from]! < asked.start),
      ),
    );
    const knownSet: ReadonlySet<IState> = new Set(known);
    const begun: readonly IState[] = beginStates({
      timed: heard,
      // What begins behind an earlier part of this run begins where that has left its body.
      pieces:
        moved.length === 0 || known.length === members.length
          ? pieces
          : layRuns(pieces, [{ pieces: moved }]),
      members,
      second: asked.start,
      known,
      tell,
    });
    const begunSet: ReadonlySet<IState> = new Set(begun);
    /** Whether nothing went before a part made of points, so that its rig lays it. */
    const isLaid = (part: IPart): boolean =>
      part.loose !== null && rigs[part.body]!.rig.rig.loose![part.loose]!.type !== "joints" &&
      !known.some((one) => one.part.body === part.body && one.part.loose === part.loose) && handedState(heard, part, asked.start) === null;
    const given: readonly IState[] = begun.filter(({ part }) => !isLaid(part));
    const settling: readonly number[] = lags
      ? []
      : own.filter(
          (body) =>
            rigs[body]!.settles === true &&
            members.some(
              ({ part }) =>
                part.body === body && (isLaid(part) || part.loose === null),
            ),
        );
    const settles: boolean =
      settling.length > 0 &&
      known.length === 0 &&
      (freeSet.size === 0 ||
        [...freeSet].every((body) => rigs[body]!.settles === true)) &&
      !startsMoved(timed, members);
    if (!settles)
      for (const body of settling)
        tell(
          stagingFinding({
            kind: "conflict",
            severity: "warning",
            segments: ["bodies", body, "settles"],
            value: true,
            expected: "Nothing that moves already when its parts begin",
            reason: `Its parts begin at ${asked.start} s beside something that already moves, so not everything can come to rest first. They have the shape that their rig lays, and go along with what holds them.`,
            fix: "Lay them in the rig as they shall begin, or let the body exist earlier.",
          }),
        );

    const ends: ReturnType<typeof endsOfLoose> = endsOfLoose({
      timed: heard,
      pieces,
      runs,
      interval: stage,
      begin: asked.start,
      moves,
      leads: (body, link) => ledByBody.get(body)?.has(link) ?? false,
      tell,
    });
    const held: ReturnType<typeof holdsOfLoose> = holdsOfLoose({
      timed: heard,
      interval: stage,
      moves,
      place: placeBegun(heard, pieces, begun, asked.start),
      kept,
      ends,
    });
    const strands: ReturnType<typeof strandsOfLoose> = strandsOfLoose({
      timed: heard,
      interval: stage,
      moves,
      ends,
      tell,
    });
    /** Everything that holds, in the order in which the simulation numbers it. */
    const holding: readonly string[] = [...held.holds, ...strands].map(
      ({ key }) => key,
    );
    const led: IProps["led"] = [...leading.led, ...ends.led];
    /** Whether a number belongs to no body outside of the simulation. */
    const isMade = (body: number): boolean => body >= staging.bodies.length;
    const names = {
      parts: members.map(({ part: { body, loose } }) => `${body}/${loose}`),
      // A made frame is named by its place among them, whatever the staging counts.
      solids: led.map(({ body, link, solid }) => `${isMade(body) ? `made ${body - staging.bodies.length}` : body}/${link}/${solid?.id ?? ""}`),
      // A simulation goes on from the places and the speeds of what followed, and from nothing else of it.
      ...(lags && { follows: true }),
    };
    const fitsOf = (holds: readonly string[]): string => JSON.stringify(
      { ...names, holds } satisfies IFits,
    );
    // A memory knows itself which of its holds have let go. Without it they are left out.
    const knowsSet: ReadonlySet<string> = new Set(
      fits === "" ? [] : (JSON.parse(fits) as IFits).holds,
    );
    const same: readonly string[] = holding.filter(
      (key) => !allParted.has(key) || knowsSet.has(key),
    );
    const goesOn: boolean = known.length === members.length &&
      fitsOf(same) === fits &&
      known.every((state) => begunSet.has(state));
    const holds: readonly string[] = goesOn
      ? same
      : holding.filter((key) => !allParted.has(key));
    const holdsSet: ReadonlySet<string> = new Set(holds);

    const changes: ReturnType<typeof changesOfLoose> = changesOfLoose(
      heard,
      pieces,
      bodies,
    );
    changes.findings.forEach(tell);
    const contacts: readonly IContact[] = [
      ...contactsOfLoose(heard, moves),
      ...leading.absent.map(({ body, during }): IContact => ({
        statement: -1, a: [{ body, link: null, loose: null }], b: members.map((
          { part },
        ) => part), during, response: "passes", resists: null, breaks: null,
      })),
    ];
    const laws: IProps["laws"] = readLaws({
      timed: heard,
      pieces,
      runs,
      bodies: own,
      interval: stage,
      tell,
      owns: (body, link) => moves({ body, link, loose: null }),
      finds: moves,
    });
    // In a staging without a length everything that holds at its second holds as long as it is run.
    const last = (during: IAutoMovieMotionInterval): IAutoMovieMotionInterval => (isStill
      ? asked
      : during);

    const unit: string = `${staging.staging.id}/${members.map(({ part: { body, loose } }) => `${staging.bodies[body]!.id}.${loose ?? ""}`).join("+")}/${index}`;
    const name: string = asked.start === stage.start
      ? unit
      : `${unit}/on/${behind}`;
    const handedStart = (): readonly IState[] =>
      given.map((state) => {
        if (goesOn || !knownSet.has(state)) return state;
        const handed: IAutoMovieStagingResult<IState, IState> = AutoMoviePhysicsLooseHanding.hand({ state, continues: true });
        for (const finding of findingsOf(handed))
          tell(rebaseLooseFinding(finding, ["bodies", state.part.body]));
        return handed.value;
      });
    const common = {
      led,
      contacts: contacts.map((one) => ({ ...one, during: last(one.during) })),
      gravity,
      tolerance,
      interval: asked,
    };
    const activeSupports = !lags && supports.length > 0
      ? supports.filter(({ during, body, part }) =>
          during.start < asked.end && during.end > asked.start &&
          members.some((one) => one.part.body === body && one.part.loose === part))
      : undefined;
    const answer: ReturnType<IPasses["simulateLoose"]> = lags
      ? heard.passes.followLoose(name, {
          ...common,
          // What follows by its lag hangs beside its carrier at once, which takes no search.
          start: given.length === 0 ? ("settled" as const) : handedStart(),
          bodies: bodies.flatMap(
            ({ body, rig, loose, pieces: carrier }) => (carrier === null
              ? []
              : [{ body, rig, loose, pieces: carrier }]),
          ),
          laws: laws.flatMap(
            (law) => (law.type === "field" || law.type === "fluid"
              ? [{ ...law, during: last(law.during) }]
              : []),
          ),
          changes: changes.changes.filter((one) => one.type === "shape"),
        })
      : heard.passes.simulateLoose(name, {
          ...common,
          ...(activeSupports && { supports: activeSupports }),
          ...(goesOn && !settles && releasedSupportAt === asked.start && { releasedSupportAt }),
          start: settles
            ? given.length === 0
              ? ("settled" as const)
              : { type: "settled" as const, states: given }
            : handedStart(),
          bodies,
          holds: held.holds.flatMap(({ key, hold }) => (holdsSet.has(key)
            ? [{ ...hold, during: last(hold.during) }]
            : [])),
          strands: strands.flatMap(({ key, strand }) => (holdsSet.has(key)
            ? [{ ...strand, during: last(strand.during) }]
            : [])),
          changes: changes.changes.map((one) => (one.type === "edge"
            ? { ...one, move: joinKnots(one.move) }
            : one)),
          locks: locksOfLoose(heard, members).map((one) => ({
            ...one,
            during: last(one.during),
          })),
          drives: drivesOfLoose(timed, pieces, members, stage),
          laws: laws.map((law) => ({
            ...law,
            during: law.type === "impulse" ? law.during : last(law.during),
          })),
          most: OPERATIONS * Math.max(1, stage.end - stage.start),
        });
    for (const finding of findingsOf(answer))
      tell(rebaseLooseFinding(finding, own.length === 1 ? ["bodies", own[0]!] : ["bodies"]));

    const { value } = answer;
    if (!lags)
      for (const { part: { body, loose } } of value.end) {
        if (loose === null) continue;
        // Joints released by a change have no part in the declared rig.
        const part = timed.staging.bodies[body]!.rig.rig.loose?.[loose];
        if (part)
          simulated.push({ body, part: part.id, interval: isStill ? life : asked });
      }
    for (const [at, { body }] of bodies.entries()) {
      const parts: readonly IAutoMovieStagedLoose[] = value.loose[at] ?? [];
      if (parts.length === 0) continue;
      let list = stored.get(body);
      if (list === undefined) {
        list = [];
        stored.set(body, list);
      }
      if (isStill) {
        for (const one of parts)
          if (one.interval.start === asked.start) list.push(stopPart(one));
      } else {
        list.push(...parts);
      }
    }
    moved.push(
      ...value.pieces
        .filter(({ place, coordinates, parted }) => place !== null || parted !== undefined || coordinates.some((
          curve,
        ) => curve !== null))
        .map((one) => (isStill ? stopPieces(one, life) : one)),
    );
    const strandStatements: ReadonlySet<number> = new Set(
      strands.map(({ strand }) => strand.statement),
    );
    for (const { kind, statement } of value.events) {
      const resolved = statement === -1
        ? undefined
        : staging.statements[statement];
      if (kind !== "parted" || resolved === undefined) continue;
      const { address, statement: { type } } = resolved;
      if (type === "relation" || strandStatements.has(statement))
        allParted.add(addressKey(address));
    }
    // The simulation shares a pull among all that bears it. What stands for a finished movement bears nothing.
    if (!isStill) {
      for (const load of value.loads)
        if (!isMade(load.body)) allLoads.push(load);
      const nameOf = (part: IPart): IPart => (isMade(part.body)
        ? { ...part, body: -1 }
        : part);
      for (const event of value.events)
        allEvents.push({ ...event, a: nameOf(event.a), b: event.b && nameOf(event.b) });
      const opened: NonNullable<ILooseRun["opened"]> = loopsOpened(
        staging,
        value,
        begun,
        asked.end,
      );
      if (opened.length > 0) allOpened.push(...opened);
    }
    endStates = value.end;
    releasedSupportAt = answer.success && activeSupports?.some(({ during }) => during.end === asked.end)
      ? asked.end
      : undefined;
    fits = fitsOf(holds);
    kept = held.kept;
  }
  return answerWith(
    {
      interval,
      pieces: expressRunRoots({ ...timed, passes }, pieces, moved),
      ...(simulated.length === 0 ? {} : { simulated }),
      ...(allOpened.length === 0 ? {} : { opened: allOpened }),
      loose: [...stored].sort(([a], [b]) => a - b).map(([body, parts]) => ({
        body,
        parts,
      })),
      loads: allLoads,
      events: allEvents,
      end: endStates,
      ...(releasedSupportAt === interval.end && { releasedSupportAt }),
      fits,
      parted: [...allParted],
      kept,
    },
    findings,
  );
}

/** Operations for each second of film after which a run stops, which is told. A guess of what nobody waits longer for. */
const OPERATIONS: number = 1_099_511_627_776;

/** Rebase a physics loose finding onto staging body paths while keeping its original path and producer as a cause. */
function rebaseLooseFinding(
  finding: IPasses.IFinding,
  segments: readonly (string | number)[],
): IPasses.IFinding {
  return {
    ...finding,
    segments,
    causes: [finding],
  };
}

/** What the memory of a state belongs to. */
interface IFits {
  readonly parts: readonly string[];
  readonly holds: readonly string[];
  readonly solids: readonly string[];

  /** Whether the parts followed by their lag. Absent, they were simulated. */
  readonly follows?: boolean;
}

/**
 * Seconds at which the things that move by themselves change, at which a relation that keeps a place takes it, and
 * at which a common mass that holds something takes up a body or lets one go.
 */
function bordersOf(
  timed: ITimed,
  { members }: ILooseRequest,
): readonly number[] {
  const { staging, schedule: { seconds } } = timed;
  const moves: (part: IPart) => boolean = movesIn(staging, members);
  const result: number[] = [];
  for (const { from, to } of members)
    result.push(seconds[from]!, seconds[to]!);
  for (let number: number = 0; number < staging.statements.length; ++number) {
    const { statement, frames } = staging.statements[number]!;
    const isHold: boolean =
      statement.type === "relation" && statement.meet === "frames";
    const isWay: boolean =
      statement.type === "influence" &&
      statement.law.type === "tie" &&
      statement.law.stretch === null;
    if (!isHold && !isWay) continue;
    const ends = isWay ? frames : frames.slice(0, 2);
    const during: IAutoMovieMotionInterval = statementInterval(staging, seconds, number);
    if (
      during.start > during.end || !ends.some((frame) => movesFrame(staging, frame, moves))
    )
      continue;
    const keeps: boolean = isHold && Object.values(holdOf(staging, number)).some((
      direction,
    ) => direction?.type === "kept" || direction?.type === "rested");
    const partsAtEnd: boolean =
      isHold &&
      statement.type === "relation" &&
      statement.end?.speed !== undefined &&
      statement.end.speed > 0;
    if (keeps) result.push(during.start);
    if (partsAtEnd) result.push(during.end);
    for (const frame of ends)
      for (const named of massesOfFrame(frame)) {
        const groups = groupsOfMass(timed, named, during);
        for (let i: number = 1; i < groups.length; ++i)
          result.push(groups[i]!.during.start);
      }
  }
  return result;
}

/**
 * Whether a body goes on from an earlier motion, starts with a loose joint that is not at rest at its rest value, or
 * has joints that are released, which are in a pose then.
 */
function startsMoved(
  { staging }: ITimed,
  members: readonly ILooseRequest.IMember[],
): boolean {
  return members.some(({ part: { body, loose }, joints }) => {
    if (joints !== undefined) return true;
    const { rig, start } = staging.bodies[body]!;
    if (loose === null || start === null) return false;
    if (start.loose !== undefined) return true;
    return looseCoordinates(staging.bodies[body]!, loose).some(
      (one) => start.values[one] !== rig.coordinates[one]!.rest || start.rates[one] !== 0,
    );
  });
}

/** The first state of a block, as one that stands in a time without a length. */
function stopPart(one: IAutoMovieStagedLoose): IAutoMovieStagedLoose {
  const width: number = 3 * one.points;
  return {
    ...one,
    interval: { start: one.interval.start, end: one.interval.start },
    step: 1,
    places: one.places.slice(0, width),
    speeds: new Float32Array(width),
  };
}

/** Curves that stand at their first values. */
function stopPieces(
  one: IAutoMovieResolvedPieces,
  interval: IAutoMovieMotionInterval,
): IAutoMovieResolvedPieces {
  const stop = (
    curve: IAutoMovieStagedCurve | null,
  ): IAutoMovieStagedCurve | null => {
    if (curve === null) return null;
    const values: Float64Array = new Float64Array(curve.width);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      interval.start,
      "right",
      values,
    );
    return standCurve(curve.kind, values, interval);
  };
  return {
    ...one,
    interval,
    place: stop(one.place),
    attitude: stop(one.attitude),
    coordinates: one.coordinates.map(stop),
    ...(one.parted === undefined
      ? {}
      : { parted: one.parted.map(({ link, place, attitude }) => ({ link, place: stop(place)!, attitude: stop(attitude)! })) }),
  };
}
