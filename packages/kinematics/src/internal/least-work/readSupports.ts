import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { delayedSecond } from "../frame-reading/delayedSecond";
import { massGroup } from "../frame-reading/massGroup";
import type { IReserveReader } from "../mass-movement/IReserveReader";
import { declaredMasses } from "../mass-movement/declaredMasses";
import { listCarriers } from "../mass-movement/listCarriers";
import { prepareReserveReader } from "../mass-movement/prepareReserveReader";
import { readMassContacts } from "../mass-movement/readMassContacts";
import { findPieces } from "../pose-joining/findPieces";
import { statementInterval } from "../schedule-setting/statementInterval";
import { sameInput } from "../span-recalling/sameInput";
import { spanOf } from "../staged-motion/spanOf";
import { rigidFrameLink } from "../way-playing/rigidFrameLink";
import type { IBearingGroup } from "./IBearingGroup";
import type { IFault } from "./IFault";
import type { IFaults } from "./IFaults";
import type { IFinding } from "./IFinding";
import type { IFindings } from "./IFindings";
import type { IInfluenceScan } from "./IInfluenceScan";
import type { IPreparedCheck } from "./IPreparedCheck";
import type { IRequirement } from "./IRequirement";
import type { ISampled } from "./ISampled";
import type { KeptPart } from "./KeptPart";
import { bearingGroups } from "./bearingGroups";
import { contactChanges } from "./contactChanges";
import { firstLaid } from "./firstLaid";
import { frameUnknowns } from "./frameUnknowns";
import type { keepAnswers } from "./keepAnswers";
import { keptContacts } from "./keptContacts";
import { limitOf } from "./limitOf";
import { movingBodies } from "./movingBodies";
import { partsWithin } from "./partsWithin";
import type { prepareHeldReads } from "./prepareHeldReads";
import { pushedIntervals } from "./pushedIntervals";
import { searchFaults } from "./searchFaults";
import { sizeRow } from "./sizeRow";
import { statementMoments } from "./statementMoments";
import { tellFaults } from "./tellFaults";
import { weighRows } from "./weighRows";
import { wholeBody } from "./wholeBody";

/**
 * Test in every phase with a contact whether the bodies stay on what bears them.
 *
 * A reserve of 0 is the best that one corner can give, so it is asked for less the
 * tolerance, as everything else is. The curves are fitted to the moment of the weight over that tolerance, so where the
 * contacts press with less than the weight, a miss counts by its moment. A phase in which nothing bears a body is a flight and
 * asks nothing. Unknown masses and frictions leave the balance untested with their reason, and
 * so does a push whose force is not given, for its seconds. What is missing has no end where no
 * force could hold the bodies at all. A miss names the declared way that holds a root in its place,
 * and where no force would do, the limit of the contacts that is passed.
 *
 * Without gravity nothing weighs, so nothing can fall off what it touches, and nothing is asked.
 *
 * While something moves, the curves bound the load over each stretch between two knots, and where resting contacts bear
 * all of it nothing more is read. Everything else is read like every other statement, at the knots, in the middle
 * between two and at the steps of the pictures, and closer down to the tolerance of time where such a bound can decide.
 * What then still lies between two readings that hold without a bound stays listed in its part as unproved.
 * While nothing moves it is read at both ends alone.
 *
 * All joints of the bodies shift their mass, so a fault opens all of them.
 *
 * A thing without joints that only fixed bodies bear cannot move itself, and they do not move it
 * either. So whatever its statements let it do is done to it from outside, by a force that follows
 * from its movement and is no demand on its contacts. It has to lie on them with its weight alone,
 * unless the forces from outside are given.
 *
 * @param keep Gives the answers of earlier looks that still stand.
 * @param holding Adds the holders of the bodies that a balance reads.
 * @param work Charged before each proof and each reading of a balance. It changes no answer.
 * @returns One answer for each group in each phase. Their order does not depend on the movement.
 */
export function readSupports(
  props: AutoMovieKinematicsBaseChecking.IProps,
  keep: ReturnType<typeof keepAnswers>,
  holding: ReturnType<typeof prepareHeldReads>,
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<readonly IFindings[]> {
  const { staging, interval, last, beside = [] }: AutoMovieKinematicsBaseChecking.IProps = props;
  // What a simulation holds is no contact. Its force is given like that of an influence.
  const loose: readonly AutoMovieKinematicsBaseChecking.ILoose[] = props.loose ??
    [];
  const free = new Map<number, { bodies: Set<number>; relations: Set<number> }>();
  for (const one of loose) {
    let group = free.get(one.phase);
    if (!group) free.set(one.phase, group = { bodies: new Set(), relations: new Set() });
    for (const body of one.bodies) group.bodies.add(body);
    for (const relation of one.relations) group.relations.add(relation);
  }
  const schedule: IAutoMovieResolvedSchedule = loose.length === 0
    ? props.schedule
    : {
        ...props.schedule,
        phases: props.schedule.phases.map(
          (one: IPhase, phase: number): IPhase => {
            const removed = free.get(phase)?.relations;
            return !removed?.size
              ? one
              : {
                  ...one,
                  relations: one.relations.filter(
                    (relation: number): boolean => !removed.has(relation),
                  ),
                };
          },
        ),
      };
  function isLoose(phase: number, body: number): boolean {
    return free.get(phase)?.bodies.has(body) ?? false;
  }
  const answers: IFindings[] = [];
  // A placeholder belongs to this look. Sharing it across looks would
  // identify an unasked slot as a balance kept from a previous answer.
  const empty: IFindings = { violations: [], untested: [] };
  // An empty phase has one independent answer per present, free body. Keep
  // those slots even on a flight so later answers retain their indices.
  if (
    schedule.phases.every((one: IPhase): boolean => one.relations.length === 0)
  ) {
    const exists: readonly (IAutoMovieMotionInterval | null)[] = staging.bodies.map(
      (
        { fixed, from, to }: IAutoMovieResolvedBody,
      ): IAutoMovieMotionInterval | null =>
        fixed ? null : spanOf(schedule, from, to),
    );
    for (const [phase, { interval: time }] of schedule.phases.entries())
      for (const [body, life] of exists.entries())
        if (
          life &&
          life.start <= time.start &&
          time.end <= life.end &&
          !isLoose(phase, body)
        )
          answers.push(empty);
    return { success: true, value: answers };
  }
  const held: ReturnType<IPreparedCheck["holders"]> = props.prepared?.holders() ??
    AutoMovieKinematicsHolderReading.read({ staging, schedule: props.schedule });
  if (!held.success) return held;
  const indexed = new Map<readonly AutoMovieKinematicsBaseChecking.IForces[], Map<number, AutoMovieKinematicsBaseChecking.IForces[]>>();
  const paths = prepareRootPaths(props);
  const influences: IInfluenceScan = { absent: false };
  // Only the piece index survives a change of phase within this look.
  let indexedPieces: { pieces: typeof props.pieces; lookup: ReturnType<typeof findPieces.prepare> } | undefined;
  const lookupFor = (pieces: typeof props.pieces) => {
    if (indexedPieces?.pieces !== pieces)
      indexedPieces = { pieces, lookup: findPieces.prepare(pieces) };
    return indexedPieces.lookup;
  };
  function forcesFor(
    list: AutoMovieKinematicsBaseChecking.IProps["forces"],
    phase: number,
    bodies: Int32Array,
  ): IForces {
    if (!list?.length) return { applied: [], unknown: bodies };
    let groups = indexed.get(list);
    if (groups === undefined) {
      groups = new Map();
      indexed.set(list, groups);
      for (const one of list) {
        let group = groups.get(one.phase);
        if (group === undefined) groups.set(one.phase, group = []);
        group.push(one);
      }
    }
    return forcesOn(groups.get(phase), bodies);
  }
  const byPhase: IHeld[][] = schedule.phases.map((): IHeld[] => []);
  for (const one of held.value) {
    if (staging.bodies[one.body]!.fixed || isLoose(one.phase, one.body))
      continue;
    const relations: Int32Array = schedule.phases[one.phase]!.relations;
    byPhase[one.phase]!.push(
      relations === props.schedule.phases[one.phase]!.relations
        ? one
        : {
            ...one,
            relations: one.relations.filter((relation: number): boolean =>
              relations.includes(relation),
            ),
          },
    );
  }
  for (
    const [phase, { interval: time, relations }] of
    schedule.phases.entries()
  ) {
    if (!relations.length) {
      for (let index: number = 0; index < byPhase[phase]!.length; ++index)
        answers.push(empty);
      continue;
    }
    const window: IAutoMovieMotionInterval = {
      start: Math.max(interval.start, time.start),
      end: Math.min(interval.end, time.end),
    };
    let met: ReadonlyMap<number, readonly IMet[]> | null = null;
    const borne: ReadonlySet<number> = borneBodies(
      staging,
      byPhase[phase]!,
      relations,
    );
    for (const group of bearingGroups(staging, byPhase[phase]!)) {
      if (
        window.start > window.end ||
        !group.bodies.some((body: number): boolean => borne.has(body))
      ) {
        answers.push(empty);
        continue;
      }
      const { bodies }: IBearingGroup = group;
      const forces: IForces = forcesFor(props.forces, phase, bodies);
      const own: readonly IUnknown[] = Array.from(
        bodies,
        (body: number): IUnknown => wholeBody(staging, body),
      );
      met ??= listMet(props, phase, relations);
      const touching: readonly IMet[] = [
        ...new Set(Array.from(bodies).flatMap((body: number): readonly IMet[] => met!.get(body) ?? [])),
      ];
      const asked: NonNullable<IFindings["asked"]> = {
        name: `${phase}/${bodies.join()}`,
        interval: time,
        anchors: [
          ...touching.flatMap(({ anchors }) => anchors),
          ...(touching.some(({ onMass }) => onMass) ? [{ start: time.start, end: time.start }] : []),
        ],
      };
      let kept: ReturnType<typeof keep> | null = null;
      if (last !== null || beside.length > 0) {
        const others: readonly number[] = touching
          .filter(({ moving }): boolean => moving.some((
            body: number,
          ): boolean => bodies.includes(body)))
          .flatMap(({ moving }): readonly number[] => moving)
          .filter((body: number): boolean => !bodies.includes(body));
        const sources = touching.flatMap(({ elsewhere }) => elsewhere);
        const weighs: boolean = touching.some(({ onMass }) => onMass);
        kept = keep("supports", asked.name, {
          ...(sources.length && {
            elsewhere: (last) => supportSources(props, last, holding, sources, time),
          }),
          ...asked, statement: -1,
          reads: holding([...own, ...others.map((body: number): IUnknown => wholeBody(staging, body))]),
          stands: (look, oldPhase): boolean => {
            // Under other relations or phases a common mass can be that of other bodies.
            if (weighs && (look.staging !== staging || look.schedule !== props.schedule)) return false;
            const earlier = oldPhase?.(phase) ?? phase;
            return (earlier === phase && props.forces === look.forces) ||
              sameInput(forces, forcesFor(look.forces, earlier, bodies));
          },
        });
      }
      answers.push(
        kept?.whole ?? {
          ...testGroup(
            { ...props, schedule }, group, phase, own, window, forces, kept?.sources[0] ?? null, paths,
            touching.flatMap(({ onMass, moving }) => onMass ? moving : []), influences, lookupFor, work,
          ),
          asked,
        },
      );
    }
  }
  return { success: true, value: answers };
}
type IPhase = IAutoMovieResolvedSchedule["phases"][number];
type IHeld = AutoMovieKinematicsHolderReading.IHeld;
type IUnknown = IAutoMovieResolvedPart.IUnknown;
type IApplied = AutoMovieKinematicsMassMovement.IApplied;
type IKept = ReturnType<ReturnType<typeof keepAnswers>>["sources"][number];

/** The proof of contacts whose loads nothing bounds over an interval. */
const unbounded = (): null => null;

/** Part of the tolerance to which a reserve is found. */
const RESOLUTION: number = 0.1;

/** What the balance of a body reads of one relation. */
interface IMet {
  /** Bodies with which its frames move. One on a common mass also moves with all that is carried there. */
  readonly moving: readonly number[];

  /** Whether one of its frames lies on a common mass at the second that is read. */
  readonly onMass: boolean;

  /** Frames fixed at an earlier moment or following a delayed movement. */
  readonly elsewhere: readonly IAutoMovieResolvedFrame[];

  /** Moments at which it stands. A frame of a contact may stay where it was at another moment. */
  readonly anchors: readonly IAutoMovieMotionInterval[];
}

/**
 * Free bodies in a phase that are connected through its relations to an external support
 * (the world, a fixed or loose body, or a held/delayed/base frame).
 *
 * A connected component of free bodies touching only each other has no external bearing
 * and is in free flight, matching `readMassCourses.isBorne`.
 */
function borneBodies(
  staging: IAutoMovieResolvedStaging,
  held: readonly IHeld[],
  relations: Int32Array,
): ReadonlySet<number> {
  const free: Set<number> = new Set(held.map(({ body }): number => body));
  const grounded: Set<number> = new Set();
  const queue: number[] = [];
  const adj: Map<number, number[]> = new Map();
  const seed = (body: number): void => {
    if (free.has(body) && !grounded.has(body)) {
      grounded.add(body);
      queue.push(body);
    }
  };
  const connect = (a: number, b: number): void => {
    if (a === b) return;
    let listA: number[] | undefined = adj.get(a);
    if (listA === undefined) adj.set(a, listA = []);
    listA.push(b);
    let listB: number[] | undefined = adj.get(b);
    if (listB === undefined) adj.set(b, listB = []);
    listB.push(a);
  };
  for (const relation of relations) {
    const resolved: IAutoMovieResolvedStatement = staging.statements[relation]!;
    if (resolved.statement.type !== "relation") continue;
    const sideA: readonly number[] = movingBodies(resolved.frames[0]!);
    const sideB: readonly number[] = movingBodies(resolved.frames[1]!);
    const extA: boolean = sideA.length === 0 || sideA.some((body: number): boolean => !free.has(body));
    const extB: boolean = sideB.length === 0 || sideB.some((body: number): boolean => !free.has(body));
    if (extA && !extB) {
      for (const body of sideB) seed(body);
    } else if (extB && !extA) {
      for (const body of sideA) seed(body);
    } else if (!extA && !extB) {
      for (const a of sideA)
        for (const b of sideB) connect(a, b);
    }
  }
  for (let head: number = 0; head < queue.length; ++head) {
    for (const next of adj.get(queue[head]!) ?? []) {
      if (!grounded.has(next)) {
        grounded.add(next);
        queue.push(next);
      }
    }
  }
  return grounded;
}

/** List the relations of a phase by each body that places a frame of them. */
function listMet(
  { staging, schedule, reads }: AutoMovieKinematicsBaseChecking.IProps,
  phase: number,
  relations: Int32Array,
): ReadonlyMap<number, readonly IMet[]> {
  const met: Map<number, IMet[]> = new Map();
  let carriers: ReturnType<typeof listCarriers> | undefined;
  for (const relation of relations) {
    const statement: IAutoMovieResolvedStatement = staging.statements[relation]!;
    const frames: readonly IAutoMovieResolvedFrame[] = statement.frames.slice(
      0,
      2,
    );
    const masses: readonly Int32Array[] = frames.flatMap(massesNow);
    const one: IMet = {
      moving: [
        ...frames.flatMap(movingBodies),
        ...masses.flatMap((own) => {
          carriers ??= listCarriers({ staging, schedule, phase });
          return massGroup(carriers, own);
        }),
      ],
      onMass: masses.length > 0,
      elsewhere: frames.flatMap(otherClocks),
      anchors: statementMoments(statement, reads.statements[relation]!).map((
        moment: number,
      ): IAutoMovieMotionInterval =>
        ({ start: schedule.seconds[moment]!, end: schedule.seconds[moment]! })),
    };
    for (const body of new Set(frames.flatMap(bodiesOfFrame))) {
      const own: IMet[] | undefined = met.get(body);
      if (own === undefined) met.set(body, [one]);
      else own.push(one);
    }
  }
  return met;
}

/** The bodies of each common mass that a frame reads at the second that is asked. */
function massesNow(frame: IAutoMovieResolvedFrame): readonly Int32Array[] {
  if (frame.type !== "derived") return [];
  const { type } = frame.rule;
  if (type === "held" || type === "delayed" || type === "base") return [];
  return [...(type === "mass" ? [frame.bodies] : []), ...frame.of.flatMap(massesNow)];
}

/** Only the outer clock applies here. A nested one starts from its parent's reading. */
function otherClocks(frame: IAutoMovieResolvedFrame): readonly IAutoMovieResolvedFrame[] {
  if (frame.type !== "derived") return [];
  return frame.rule.type === "held" || frame.rule.type === "delayed"
    ? [frame] : frame.of.flatMap(otherClocks);
}

/**
 * A held or delayed frame places a contact without carrying its load.
 * Follow the same clock changes as placeRelationSide, including the
 * first available pose. Off-clock edits need not move this contact.
 */
function supportSources(
  { staging, schedule, pieces, loose }: AutoMovieKinematicsBaseChecking.IProps,
  last: AutoMovieKinematicsBaseChecking.ILast,
  holding: ReturnType<typeof prepareHeldReads>,
  frames: readonly IAutoMovieResolvedFrame[],
  time: IAutoMovieMotionInterval,
): readonly Pick<IRequirement, "interval" | "reads">[] | null {
  const sources: Pick<IRequirement, "interval" | "reads">[] = [];
  let momentNames: readonly string[] | undefined;
  let oldMomentIndex: Map<string, number> | undefined;
  const oldSecondOf = (moment: number): number | undefined => {
    if (last.staging === staging) return last.schedule.seconds[moment];
    if (momentNames === undefined) {
      momentNames = AutoMovieKinematicsStagingNaming.nameMoments(staging);
      oldMomentIndex = new Map();
      const priorNames = AutoMovieKinematicsStagingNaming.nameMoments(last.staging);
      for (let i: number = 0; i < priorNames.length; ++i)
        oldMomentIndex.set(priorNames[i]!, i);
    }
    const oldMoment: number | undefined = oldMomentIndex!.get(momentNames[moment]!);
    return oldMoment === undefined ? undefined : last.schedule.seconds[oldMoment];
  };
  const follow = (frame: IAutoMovieResolvedFrame, interval: IAutoMovieMotionInterval): boolean => {
    if (frame.type === "derived") {
      if (frame.rule.type === "held") {
        const second = schedule.seconds[frame.moment]!;
        return Object.is(second, oldSecondOf(frame.moment)) &&
          follow(frame.of[0]!, { start: second, end: second });
      }
      if (frame.rule.type === "delayed") {
        const at = (second: number, from: typeof pieces) =>
          delayedSecond(frame, second, "right", -Infinity, firstLaid(from)).second;
        const start = at(interval.start, pieces);
        const end = at(interval.end, pieces);
        return Object.is(start, at(interval.start, last.pieces)) &&
          Object.is(end, at(interval.end, last.pieces)) &&
          follow(frame.of[0]!, { start, end });
      }
      if (frame.rule.type === "mass") {
        // placeRelationSide adds what the named bodies bear at the
        // source time. The holder of that load alone cannot tell its pose.
        if (loose?.length || last.staging !== staging || last.schedule !== schedule) return false;
        const phaseOf = (at: number) => schedule.phases.findIndex(({ interval: span }) =>
          span.start <= at && at <= span.end);
        const first = phaseOf(interval.start);
        const end = phaseOf(interval.end);
        if (first < 0 || end < first) return false;
        for (let phase = first; phase <= end; ++phase) {
          const span = schedule.phases[phase]!.interval;
          const bodies = massGroup(listCarriers({ staging, schedule, phase }), frame.bodies);
          sources.push({
            interval: { start: Math.max(span.start, interval.start), end: Math.min(span.end, interval.end) },
            reads: holding(bodies.map((body) => wholeBody(staging, body))),
          });
        }
      } else if (frame.bodies.length)
        sources.push({ interval, reads: holding(Array.from(frame.bodies, (body) => wholeBody(staging, body))) });
      return frame.of.every((part) => follow(part, interval));
    }
    sources.push({ interval, reads: holding(frameUnknowns(staging, frame)) });
    return true;
  };
  return frames.every((frame) => follow(frame, time)) ? sources : null;
}

interface IForces {
  readonly applied: readonly IApplied[];
  readonly unknown: Int32Array;
}

/** An empty force entry states zero. Missing entries leave the corresponding pushes untested. */
function forcesOn(
  forces: AutoMovieKinematicsBaseChecking.IProps["forces"],
  bodies: Int32Array,
): IForces {
  if (!forces?.length) return { applied: [], unknown: bodies };
  const applied: IApplied[] = [];
  const known = new Set<number>();
  const wanted = new Set(bodies);
  for (const one of forces) {
    if (
      !one.bodies.some((body: number): boolean => wanted.has(body))
    )
      continue;
    for (const body of one.bodies) known.add(body);
    for (const force of one.applied) applied.push(force);
  }
  return {
    applied,
    unknown: known.size
      ? bodies.filter((body: number): boolean => !known.has(body))
      : bodies,
  };
}

/**
 * Give the parts that stand and in which the same contacts bear in the same way as before.
 *
 * Both ends of a part are read from the inside, so a change that only touches it is not read.
 */
function keepBorne(
  { part, contacts }: IKept,
  now: NonNullable<IFindings["contacts"]>,
  interval: IAutoMovieMotionInterval,
): KeptPart {
  const changed: readonly IAutoMovieMotionInterval[] | null = contacts &&
    contactChanges(contacts, now, interval);
  return (time) =>
    changed === null || changed.some((one): boolean => one.start < time.end && one.end > time.start)
      ? null
      : part(time);
}

/**
 * Test the balance of bodies that are borne together, over a part of one phase.
 *
 * A reading ends once its reserve is known to within a share of the tolerance, so a part that is
 * kept can differ by that much from one that is read again.
 *
 * @param before What stands of the last look at the same forces, or `null`.
 */
function testGroup(
  props: AutoMovieKinematicsBaseChecking.IProps,
  { first, bodies }: IBearingGroup,
  phase: number,
  own: readonly IUnknown[],
  window: IAutoMovieMotionInterval,
  { applied, unknown }: IForces,
  before: IKept | null,
  pathsOfRoots: ReturnType<typeof prepareRootPaths>,
  carriers: readonly number[],
  influences: IInfluenceScan,
  lookupFor: typeof findPieces.prepare,
  work: IAutoMovieWorkObserver | undefined,
): IFindings {
  const { staging, schedule, pieces } = props;
  const near: number = staging.staging.tolerance.distance;
  const { id, rig } = staging.bodies[first]!;
  const lookup = () => lookupFor(pieces);
  const contacts = readMassContacts({
    staging,
    schedule,
    pieces,
    bodies,
    phase,
    ...(props.prepared && { weigh: props.prepared.weigh }),
  }, lookup);
  if (
    contacts.success &&
    (contacts.value.length === 0 ||
    AutoMovieGeometryVector3.length(staging.staging.gravity) === 0)
  )
    return { violations: [], untested: [] };
  const writes: readonly IUnknown[] | undefined = contacts.success
    ? supportWritableUnknowns(staging, bodies, contacts.value)
    : undefined;
  const asked: Pick<IRequirement, "of" | "statement" | "bodies" | "reads" | "writes"> = {
    of: limitOf(id, rig.links[0]!.id, "support", 0, "m"),
    statement: -1,
    bodies: [...bodies],
    reads: own,
    ...(writes === undefined ? {} : { writes }),
  };
  // A friction that nothing states leaves open how far a push across is held. What misses over contacts that
  // never slip misses at any friction, so the balance is read like that, and stays untested all the same.
  const unstated = contacts.success
    ? contacts.value.find(({ at }) => at.normal && at.friction === null)
    : undefined;
  const open: string | null = unstated
    ? `Relation ${unstated.at.relation} states no friction, so a push across it cannot be judged.`
    : null;
  // Contacts that are only assumed tell nothing of the balance.
  const reader: IAutoMovieStagingResult<IReserveReader, unknown> = contacts.success
    ? prepareReserveReader({
        keepOpening: work === undefined,
        staging,
        schedule,
        pieces,
        bodies,
        phase,
        contacts: open === null
          ? contacts.value
          : contacts.value.map((one) => one.at.normal && one.at.friction === null
            ? { ...one, at: { ...one.at, friction: Infinity } }
            : one),
        carriers,
        applied,
        tolerance: RESOLUTION * near,
        shift: near,
        moved: applied.length === 0 && bodies.every((body) =>
          staging.bodies[body]!.rig.links.every(({ count }) => count === 0),
        ),
      }, lookup)
    : contacts;
  if (!reader.success)
    return tellFaults(asked, window, {
      faults: [],
      missing: reader.errors[0]?.reason ?? "The balance has no answer.",
    });
  const { parts, read, within }: IReserveReader = reader.value;
  const borne: Pick<IFindings, "contacts"> = contacts.success
    ? { contacts: keptContacts(contacts.value) }
    : {};
  const kept: KeptPart = before !== null && borne.contacts
    ? keepBorne(before, borne.contacts, schedule.phases[phase]!.interval)
    : () => null;
  const pushes: readonly IAutoMovieMotionInterval[] = unknown.length
    ? pushedIntervals(props, unknown, influences)
    : [];
  // A proof over contacts that never slip says nothing about the stated ones.
  const proof: IReserveReader["within"] = open === null ? within : undefined;
  /** Leave every searched part open where its passing readings rest on a friction that nothing states. */
  const unproved = (searched: IFaults): IFaults => open === null ? searched : {
    ...searched,
    missing: searched.missing ?? open,
    ...(searched.parts && { parts: searched.parts.map((one) => ({ ...one, missing: one.missing ?? open })) }),
  };
  const found: readonly IFindings[] = divide(window, pushes).map(
    ({ interval, pushed }): IFindings =>
      tellFaults(
        asked,
        interval,
        pushed
          ? {
              faults: [],
              missing: "The force from outside that acts on the bodies is not given over time.",
            }
          : unproved(searchFaults({
              parts: partsWithin(parts, interval),
              side: "right",
              kept,
              // Without any proof the same readings decide, and all that lies between them stays open.
              within: proof && work
                ? (interval) => {
                    work.debit("operations");
                    return proof(interval);
                  }
                : proof ?? unbounded,
              retains: true,
              ...(proof && { finest: staging.staging.tolerance.time }),
              read: (second, side): ISampled | string => {
                work?.debit("operations");
                const reserve: ReturnType<IReserveReader["read"]> = read(second, side, false);
                if (!reserve.success)
                  return reserve.errors[0]?.reason ?? "The balance has no answer.";
                const sampled: ISampled = weighRows(second, [
                  sizeRow("", "m", reserve.value, [0, Infinity], near),
                ]);
                if (sampled.weight <= 1) return sampled;
                const { origin } = reserve;
                return { ...sampled, reserve: { second, side, ...(origin && { origin }) } };
              },
            })),
      ),
  );
  return {
    violations: found.flatMap((one) => one.violations).map((miss): IFinding => {
      const { reserve }: IFault["remains"] = miss.remains;
      const paths: readonly IAutoMovieStagingOpponent[] = pathsOfRoots(bodies, miss.worst);
      // A finite miss is measured toward where the load is borne. Like an impossible
      // load it names the limit that is proven passed at the very same sided sample.
      if (!reserve)
        return paths.length === 0 ? miss : { ...miss, against: paths };
      const limits = reader.value.limits(reserve.second, reserve.side, { body: id, part: rig.links[0]!.id });
      const remains: IFault["remains"] = { ...miss.remains, reserve: { ...reserve, limits } };
      return {
        ...miss,
        remains,
        ...(paths.length + limits.length > 0 && { against: [...paths, ...limits] }),
      };
    }),
    untested: found.flatMap((one) => one.untested),
    parts: found.flatMap((one) => one.parts ?? []),
    ...borne,
  };
}

/**
 * Derive writable freedoms for a support miss separately from whole-body measurement reads.
 *
 * Keeps each body's root plus only coordinates whose link is an ancestor of either a link
 * carrying nonzero mass (or vessel contents) or a contact link participating in the group's
 * bearing contacts. Rig couplings and conditional ranges are closed over downstream in
 * `chooseSpans.grow` via `reads.ties`.
 */
function supportWritableUnknowns(
  staging: IAutoMovieResolvedStaging,
  bodies: Int32Array,
  contacts: readonly AutoMovieKinematicsMassMovement.IContact[],
): readonly IUnknown[] {
  const contactCoordinates = new Map<number, Set<number>>();
  for (let i: number = 0; i < contacts.length; ++i) {
    const rel = staging.statements[contacts[i]!.at.relation];
    if (rel === undefined) continue;
    for (let f: number = 0; f < 2; ++f) {
      const frame = rel.frames[f];
      if (!frame) continue;
      for (const { body, coordinates } of frameUnknowns(staging, frame)) {
        let known = contactCoordinates.get(body);
        if (!known) contactCoordinates.set(body, known = new Set());
        for (const coordinate of coordinates) known.add(coordinate);
      }
    }
  }
  return Array.from(bodies, (body: number): IUnknown => {
    const { rig } = staging.bodies[body]!;
    const masses = declaredMasses(rig);
    if (typeof masses === "string") return wholeBody(staging, body);
    const activeLinks = new Set<number>();
    const markAncestors = (link: number): void => {
      for (let at: number = link; at > 0 && !activeLinks.has(at); at = rig.links[at]!.parent)
        activeLinks.add(at);
    };
    // Declaration order need not be parent order.
    const filled = new Set(rig.rig.links.flatMap(({ id, contents }) => contents?.length ? [id] : []));
    for (let link: number = 1; link < rig.links.length; ++link) {
      if (masses[link]!.mass > 0 || filled.has(rig.links[link]!.id))
        markAncestors(link);
    }
    const contact = contactCoordinates.get(body);
    const coords: number[] = [];
    for (let c: number = 0; c < rig.coordinates.length; ++c) {
      const link: number = rig.coordinates[c]!.link;
      if ((link > 0 && activeLinks.has(link)) || contact?.has(c)) coords.push(c);
    }
    return { body, root: true, coordinates: Int32Array.from(coords) };
  });
}

/** The declared ways that hold a root of these bodies at a second, so that its mass cannot give way there. */
function prepareRootPaths(
  { staging, schedule }: AutoMovieKinematicsBaseChecking.IProps,
) {
  type Path = { number: number; interval: IAutoMovieMotionInterval };
  let paths: Map<number, Path[]> | undefined;
  return (bodies: Int32Array, second: number): readonly IAutoMovieStagingOpponent[] => {
    if (!paths) {
      paths = new Map();
      for (const [number, { statement, frames }] of staging.statements.entries()) {
        if (statement.type !== "path" || statement.course.type === "rate") continue;
        const interval = statementInterval(staging, schedule.seconds, number);
        const carried = rigidFrameLink(frames[0]!, schedule.seconds, interval.start);
        if (carried === null || carried.link !== 0) continue;
        let own = paths.get(carried.body);
        if (!own) paths.set(carried.body, own = []);
        own.push({ number, interval });
      }
    }
    const found: number[] = [];
    for (const body of bodies)
      for (const { number, interval } of paths.get(body) ?? [])
        if (interval.start <= second && second <= interval.end) found.push(number);
    return found.sort((a, b) => a - b).map((number) => ({
      type: "statement", statement: staging.statements[number]!.address,
    }));
  };
}

/** Divide a time into the parts in which something pushes and those in which nothing does. */
function divide(
  { start, end }: IAutoMovieMotionInterval,
  pushes: readonly IAutoMovieMotionInterval[],
): readonly { readonly interval: IAutoMovieMotionInterval; readonly pushed: boolean }[] {
  const pushedAt = (second: number): boolean => pushes.some(
    (one: IAutoMovieMotionInterval): boolean => one.start <= second && second <= one.end,
  );
  if (start === end)
    return [{ interval: { start, end }, pushed: pushedAt(start) }];
  const inside: readonly number[] = pushes.flatMap((one): number[] => [one.start, one.end]).filter(
    (second: number): boolean => second > start && second < end,
  );
  const cuts: readonly number[] = [...new Set([start, ...inside, end])].sort(
    (a: number, b: number): number => a - b,
  );
  return cuts.slice(1).map((next: number, index: number) => ({
    interval: { start: cuts[index]!, end: next },
    pushed: pushedAt((cuts[index]! + next) / 2),
  }));
}
