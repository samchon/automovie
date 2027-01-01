import { AutoMovieGeometryDependency } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingHeld,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IRootCurves } from "../curve-writing/IRootCurves";
import { overwriteCurve } from "../curve-writing/overwriteCurve";
import { findingsOf } from "../finding-placing/findingsOf";
import { tellAt } from "../finding-placing/tellAt";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { holdFindings } from "../leg-solving/holdFindings";
import { playMovement } from "../leg-solving/playMovement";
import { simulatedIn } from "../loose-running/simulatedIn";
import type { IOutside } from "../outside-influence/IOutside";
import { rootUnderMass } from "../root-carrying/rootUnderMass";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { lookUntil } from "../span-correcting/lookUntil";
import { sameInput } from "../span-recalling/sameInput";
import { applyJointImpacts } from "../strike-resolving/applyJointImpacts";
import { meetOutside } from "../strike-resolving/meetOutside";
import { prepareIncoming } from "../strike-resolving/prepareIncoming";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import type { IMassAsked } from "./IMassAsked";
import type { IMassFound } from "./IMassFound";
import type { IMassGroup } from "./IMassGroup";
import { askLed } from "./askLed";
import { beginMass } from "./beginMass";
import { countSeen } from "./countSeen";
import { endMass } from "./endMass";
import { findLed } from "./findLed";
import { findMassGroups } from "./findMassGroups";
import { leadInWorld } from "./leadInWorld";
import { prepareMassInputs } from "./prepareMassInputs";
import { prepareMassReaders } from "./prepareMassReaders";
import { wayOfMass } from "./wayOfMass";
import { weighPhase } from "./weighPhase";
import { wishMass } from "./wishMass";

/**
 * Move the common masses that one step works on over their contacts and through the air, and
 * place the roots that only a mass carries.
 *
 * What comes later decides how a mass sets off, so one call covers all later phases that still move it by more
 * than a part of the tolerance, or all to the end of its time where masses hold each other.
 * What lies behind the seconds that this step finishes is found again by a later one. So only the way up to
 * there is laid, and only what stands against that one is told. A way that is called off at a known cut is laid
 * no farther than it is looked at (`lookUntil`).
 *
 * Masses that hold each other are moved by one call, and any other one by its own. The joints
 * stay as they are in `pieces`. So the call can be repeated with the joints as they were
 * corrected, until both fit. Masses for which a call finds nothing stay on their first way, and
 * what is wrong with them is told.
 *
 * @param movement The movement on which the roots are laid, with the masses of earlier steps.
 * @param pieces The movement from which contacts, joints and turning are read.
 * @param targets The poses through which the movement was led.
 * @param tipped Bodies on a known way that their contacts do not bear.
 * @param part What the names of the answers end with. Each call of one step has its own.
 * @param corrections Corrections already present in the pieces of the preceding round.
 * @param known Groups that the caller found. They count as long as nothing changes what they were found from.
 */
export function moveMasses(
  timed: ITimed,
  movement: IMovement,
  pieces: readonly IAutoMovieResolvedPieces[],
  step: number,
  targets: readonly IPosedTarget[],
  tipped: readonly IMassAsked[],
  part: string,
  corrections?: readonly IAutoMovieResolvedPieces[],
  known?: IMassFound,
): IAutoMovieStagingResult<IMassed> {
  const all = known?.plan?.timed === timed ? known.plan.led : findLed(timed);
  const planned: readonly IMassAsked[] = askLed(timed, step, all);
  // Before the poses are known nobody can tell how far behind a cut the way still counts.
  const looked: number = targets.length === 0
    ? Infinity
    : lookUntil(timed, targets, planned);
  const asked: readonly IMassAsked[] = [
    ...(looked === Infinity ? planned : planned.flatMap((
      one,
    ): readonly IMassAsked[] => {
      if (one.interval.start >= looked) return [];
      return [(one.until ?? Infinity) <= looked ? one : { ...one, until: looked }];
    })),
    ...tipped.filter(({ interval: { start, end } }) => start < end),
  ];
  const incoming = prepareIncoming(timed, asked);
  const arrivals = incoming.advance === null ? undefined : new Map<string, IArrival>();
  const move = (now: ITimed, name: string) => moveFrom(
    now, movement, pieces, step, targets, asked, all, name, incoming, arrivals, corrections, known,
  );
  if (incoming.advance === null) return move(timed, part);
  // Each renewal settles at least one more impact second. Start from the
  // original movement so neither a push nor a joint correction is added twice.
  for (let pass = 0; ; ++pass) {
    const held = holdFindings(timed);
    const answer = move(held.timed, pass === 0 ? part : `${part}/arrival/${pass}`);
    if (!answer.success || !incoming.advance(held.timed, answer.value.movement)) {
      held.release();
      return answer;
    }
  }
}

/** The last movement of one connected set during this step's arrivals. */
interface IArrival {
  readonly input: Parameters<ITimed["passes"]["moveMass"]>[1];
  readonly answer: ReturnType<ITimed["passes"]["moveMass"]>;
}

/** Lay one set of outside pushes and its joint changes on the unchanged first way. */
function moveFrom(
  timed: ITimed,
  movement: IMovement,
  pieces: readonly IAutoMovieResolvedPieces[],
  step: number,
  targets: readonly IPosedTarget[],
  asked: readonly IMassAsked[],
  all: readonly IMovement.ILed[],
  part: string,
  incoming: ReturnType<typeof prepareIncoming>,
  arrivals: Map<string, IArrival> | undefined,
  corrections?: readonly IAutoMovieResolvedPieces[],
  known?: IMassFound,
): IAutoMovieStagingResult<IMassed> {
  const { passes, staging, schedule } = timed;
  const { gravity, tolerance } = staging.staging;
  // What the declared impacts give follows from the speeds of now, so each call finds it anew. What is
  // wrong with one is told also where no mass moves.
  const outside: IOutside = meetOutside(timed, pieces, movement.outside, step, (
    second: number,
    changed: ReadonlyMap<number, ReadonlyMap<number, number>>,
  ): readonly IAutoMovieResolvedPieces[] => {
    const applied: IAutoMovieStagingResult<IMovement> = applyJointImpacts(timed, movement, targets, step, second, changed);
    if (!applied.success)
      applied.errors.forEach((
      finding: IPasses.IFinding,
    ): void => passes.tell(finding, second));
    else if (applied.value !== movement) {
      movement = applied.value;
      pieces = movement.pieces;
    }
    return pieces;
  }, incoming);
  if (asked.length === 0)
    return { success: true, value: { movement, held: [] } };
  const isKnown: boolean =
    known !== undefined &&
    known.pieces === pieces &&
    known.outside === outside &&
    known.asked.length === asked.length &&
    known.asked.every((one, index) => isSameAsked(one, asked[index]!));
  const found: ReturnType<typeof findMassGroups> = isKnown
    ? { success: true, value: known! }
    : findMassGroups(timed, pieces, step, asked, outside, all);
  if (!found.success) return found;
  const { groups, holds } = found.value;
  const holdsByGroup: Map<number, IMassGroup.IHold[]> = new Map();
  for (const hold of holds) {
    let listA: IMassGroup.IHold[] | undefined = holdsByGroup.get(hold.a);
    if (listA === undefined) {
      listA = [];
      holdsByGroup.set(hold.a, listA);
    }
    listA.push(hold);
    if (hold.b !== hold.a) {
      let listB: IMassGroup.IHold[] | undefined = holdsByGroup.get(hold.b);
      if (listB === undefined) {
        listB = [];
        holdsByGroup.set(hold.b, listB);
      }
      listB.push(hold);
    }
  }
  // Every group reads the same movement, and what one of its answers changes is laid on another one.
  const source = prepareMassInputs(timed, pieces);
  const massOf: ReturnType<typeof prepareMassReaders> = prepareMassReaders(
    timed,
    pieces,
    source.framePieces,
  );

  const simulated = simulatedIn(timed);
  const stated: IAutoMovieResolvedPieces[] = [...movement.stated];
  let { led } = movement;
  let masses: IMovement.IMass[] = [...movement.masses];
  const held: IAutoMovieStagingHeld[] = [];
  for (const members of joinGroups(groups.length, holds)) {
    if (groups[members[0]!]!.phases.length === 0) continue;
    const moved: ReturnType<typeof moveTogether> = moveTogether(members);
    if (!moved.success) {
      moved.errors.forEach((finding) => passes.tell(finding));
      continue;
    }
    for (const { group, own, root, held: against } of moved.value) {
      // A thing that an earlier step shared too is told as this step has it, where all its bearers count.
      if (!group.isLed)
        masses =
          masses.filter(({ bodies, interval }) => !bodies.includes(group.body) || !own.some((
          one,
        ) => overlapInTime(one.interval, interval)));
      masses.push(...own);
      held.push(...against);
      if (root !== null) lay(group, root);
    }
  }
  masses.sort(
    (a, b) => a.interval.start - b.interval.start || a.bodies[0]! - b.bodies[0]!,
  );
  const played: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
    ...movement,
    stated,
    led,
    masses,
  });
  return played.success
    ? { success: true, value: { movement: played.value, held } }
    : played;

  /** Move the masses that hold each other, and leave everything that is stated as it is. */
  function moveTogether(
    members: readonly number[],
  ): IAutoMovieStagingResult<readonly IMovedGroup[]> {
    const first: IMassGroup = groups[members[0]!]!;
    const told: ITimed = {
      ...timed,
      passes: { ...passes, tell: tellAt(passes, ["bodies", first.body]) },
    };
    const inputs: IGroup[] = [];
    for (const index of members) {
      const input: IAutoMovieStagingResult<IGroup> = prepare(
        told,
        groups[index]!,
        (second) => isHeld(index, second),
        members.length === 1,
      );
      if (!input.success) return blame(input, groups[index]!.body);
      inputs.push(input.value);
    }
    const slotOf: Map<number, number> = new Map(
      members.map((index, slot) => [index, slot]),
    );
    const joined: AutoMovieKinematicsMassMovement.IHold[] = [];
    for (const index of members)
      for (const { relation, a, b, interval } of holdsByGroup.get(index) ?? [])
        if (a === index)
          joined.push({
            relation,
            a: slotOf.get(a)!,
            b: slotOf.get(b)!,
            interval,
          });
    const names: string = members.map((index) => staging.bodies[groups[index]!.body]!.id).join(
      "+",
    );
    const unit = `${staging.staging.id}/${names}/${first.phases[0]!.phase}`;
    const input = { gravity, groups: inputs, holds: joined, tolerance: tolerance.distance };
    // A new impact changes only some sets. Compare the complete prepared
    // question, including pushes and holds, before reusing an answer.
    // Findings and root placement still belong to this pass.
    const prior = arrivals?.get(unit);
    const moved = prior && sameInput(prior.input, input)
      ? prior.answer
      : passes.moveMass(unit + part, input);
    arrivals?.set(unit, { input, answer: moved });
    for (const finding of findingsOf(moved)) {
      const [part, phase] = finding.segments;
      // The call names a phase by its number in its group. In doubt it is told.
      const isLater: boolean = part === "phases" && typeof phase === "number"
        && members.every((index) => !finishedOf(groups[index]!).phases[phase]);
      if (!isLater) told.passes.tell({ ...finding, segments: [] });
    }

    const answer: IMovedGroup[] = [];
    for (const [at, index] of members.entries()) {
      const group: IMassGroup = finishedOf(groups[index]!);
      // The step that moves it writes its record.
      if (group.isAhead || group.phases.length === 0) continue;
      const { masses: records, missed, held: against } = moved.value.groups[at]!;
      // The call speaks of all bodies of a group, and each record of those that are in it then.
      const groupHolds: readonly IMassGroup.IHold[] = holdsByGroup.get(index) ?? [];
      const own: readonly IMovement.IMass[] = records
        // cutPhases divides at until. A short closing interval may have
        // no representable midpoint distinct from its right endpoint.
        .filter(({ interval }) => interval.end <= group.until)
        .map((record) => {
          const { bodies, contacts } = phaseDuring(group, record.interval);
          const bearing: number[] = contacts.map(({ at }) => at.relation);
          for (const { interval, relation } of groupHolds)
            if (overlapInTime(interval, record.interval))
              bearing.push(relation);
          return { ...record, bodies: Int32Array.from(bodies), bearing: Int32Array.from(bearing), leads: group.isLed };
        });
      // Without a movement of its mass a body stays on its first way.
      const root: IAutoMovieStagingResult<IRootCurves | null> = group.isLed && own.length > 0
        ? rootUnderMass(
            told,
            pieces,
            groups[index]!,
            own,
            (second) => isHeld(index, second),
            massOf,
            incoming,
          )
        : { success: true, value: null };
      if (!root.success) return blame(root, group.body);
      answer.push({
        group,
        own,
        root: root.value,
        held: inputs[at]!.wishes.flatMap(
          ({ statement, second }, number): readonly IAutoMovieStagingHeld[] =>
            statement === -1 || second > group.until || missed[number]! <= tolerance.distance
              ? []
              : [
                  {
                    statement,
                    second,
                    type: "nearest",
                    reason: null,
                    against: Array.from(against[number]!, (relation) => ({
                      type: "statement",
                      statement: staging.statements[relation]!.address,
                    })),
                  },
                ],
        ),
      });
    }
    return { success: true, value: answer };
  }

  /** Whether a hold with another group acts on a group at a second. */
  function isHeld(index: number, second: number): boolean {
    const groupHolds: readonly IMassGroup.IHold[] | undefined = holdsByGroup.get(index);
    if (groupHolds === undefined) return false;
    for (const { interval: { start, end } } of groupHolds)
      if (start <= second && second <= end) return true;
    return false;
  }

  /** @param isAlone Whether nothing joins it to another mass, so it needs no more of its phases than it sees. */
  function prepare(
    told: ITimed,
    group: IMassGroup,
    isHeldAt: (second: number) => boolean,
    isAlone: boolean,
  ): IAutoMovieStagingResult<IGroup> {
    const phases: AutoMovieKinematicsMassMovement.IPhase[] = [];
    const silent: ITimed = {
      ...told,
      passes: { ...passes, tell: () => undefined },
    };
    const weigh = (
      index: number,
    ): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IPhase> => {
      const phase: IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IPhase> = weighPhase(
        group.phases[index]!.interval.start < group.until ? told : silent,
        pieces,
        group,
        index,
        outside,
        massOf,
        !isAlone,
        source,
      );
      if (phase.success) phases.push(phase.value);
      return phase;
    };
    const first: ReturnType<typeof weigh> = weigh(0);
    if (!first.success) return first;
    const start: ReturnType<typeof beginMass> = beginMass(
      told,
      pieces,
      group,
      {
        isHeldAtStart: isHeldAt(group.phases[0]!.interval.start),
        hasStartPush: (phases[0]!.pushes?.length ?? 0) > 0,
      },
      massOf,
      source,
    );
    if (!start.success) return start;
    const end: ReturnType<typeof endMass> = endMass(
      told,
      pieces,
      group,
      isHeldAt(group.phases.at(-1)!.interval.end),
      massOf,
      source,
    );
    if (!end.success) return end;
    const wishes: ReturnType<typeof wishMass> = group.isLed
      ? wishMass(told, pieces, group, targets, start.value, corrections, groups, massOf, source)
      : { success: true, value: [] };
    if (!wishes.success) return wishes;
    const wanted: readonly AutoMovieKinematicsMassMovement.IWish[] = [
      ...wishes.value,
      ...end.value.wishes,
    ];
    const seen: number = isAlone && group.isLed
      ? countSeen(
          group,
          start.value,
          end.value.state,
          wanted,
          gravity,
          tolerance.distance,
        )
      : group.phases.length;
    for (let index: number = 1; index < seen; ++index) {
      const phase: ReturnType<typeof weigh> = weigh(index);
      if (!phase.success) return phase;
    }
    const last: number = group.phases[seen - 1]!.interval.end;
    let base: IAutoMovieStagedCurve | null = null;
    if (!group.isLed) {
      const way: IAutoMovieStagingResult<IAutoMovieStagedCurve> = wayOfMass(
        told,
        pieces,
        group,
        massOf,
        source,
      );
      if (!way.success) return way;
      base = way.value;
    }
    return {
      success: true,
      value: {
        bodies: Int32Array.from(new Set(group.phases.slice(0, seen).flatMap((
          { bodies },
        ) => bodies))).sort(),
        phases,
        start: start.value,
        end: end.value.state,
        wishes: wanted.filter(({ second }) => second <= last),
        ...(base === null ? {} : { base }),
      },
    };
  }

  /** Write the way of a root into what is stated of its body. */
  function lay({ body, phases }: IMassGroup, root: IRootCurves): void {
    const time: IAutoMovieMotionInterval = {
      start: phases[0]!.interval.start,
      end: phases.at(-1)!.interval.end,
    };
    const { from, to } = staging.bodies[body]!;
    const life: IAutoMovieMotionInterval = {
      start: schedule.seconds[from]!,
      end: schedule.seconds[to]!,
    };
    let overwriteEnd: number = time.end;
    if (simulated.length > 0 && overwriteEnd < life.end) {
      let extended: boolean = true;
      while (extended && overwriteEnd < life.end) {
        extended = false;
        for (const one of simulated) {
          if (!one.bodies.includes(body)) continue;
          const interval: IAutoMovieMotionInterval =
            schedule.phases[one.phase]!.interval;
          if (interval.start <= overwriteEnd && overwriteEnd < interval.end) {
            overwriteEnd = Math.min(life.end, interval.end);
            extended = true;
          }
        }
      }
    }
    const writeTime: IAutoMovieMotionInterval =
      overwriteEnd === time.end ? time : { start: time.start, end: overwriteEnd };
    const index: number = stated.findIndex((one) => one.body === body);
    const entry: IAutoMovieResolvedPieces = stated[index]!;
    const write = (kind: "place" | "attitude"): IAutoMovieStagedCurve =>
      overwriteCurve({
        kind,
        before: entry[kind],
        curve: root[kind],
        values: firstOf(root[kind]),
        time: writeTime,
        life,
      });
    stated[index] =
      { ...entry, place: write("place"), attitude: write("attitude") };
    led = leadInWorld(led, body, time);
  }

  /** A finding that names no body gets the one that it is about. */
  function blame<Value>(
    result: Extract<IAutoMovieStagingResult<Value>, { readonly success: false }>,
    body: number,
  ): Extract<IAutoMovieStagingResult<Value>, { readonly success: false }> {
    return {
      ...result,
      errors: result.errors.map((error) => (error.segments.length === 0
        ? { ...error, segments: ["bodies", body] }
        : error)),
    };
  }
}

type IGroup = AutoMovieKinematicsMassMovement.IGroup;

/** What one call has found for one group. */
interface IMovedGroup {
  readonly group: IMassGroup;

  /** The records of its mass, each with the bodies that are in the group then. */
  readonly own: readonly IMovement.IMass[];

  /** The way of its root, or `null` when something else leads that. */
  readonly root: IRootCurves | null;

  /** What stood against the places that were wanted of it. */
  readonly held: readonly IAutoMovieStagingHeld[];
}

/** The movement with its masses moved. */
interface IMassed {
  readonly movement: IMovement;

  /** What stood against a place that was wanted of a mass. */
  readonly held: readonly IAutoMovieStagingHeld[];
}

/** Whether the mass of the same body is asked for the same time. */
function isSameAsked(one: IMassAsked, other: IMassAsked): boolean {
  return (
    one.body === other.body &&
    one.isLed === other.isLed &&
    one.until === other.until &&
    one.interval.start === other.interval.start &&
    one.interval.end === other.interval.end
  );
}

/** A group with the phases alone that this step finishes. */
function finishedOf(group: IMassGroup): IMassGroup {
  return {
    ...group,
    phases: group.phases.filter(({ interval }) => interval.end <= group.until),
  };
}

function firstOf({ width, coefficients }: IAutoMovieStagedCurve): Float64Array {
  return Float64Array.from(
    { length: width },
    (_, component) => coefficients[4 * component]!,
  );
}

/** Each record lies within one phase of the group. */
function phaseDuring(
  { phases }: IMassGroup,
  { start }: IAutoMovieMotionInterval,
): IMassGroup.IPhase {
  // The record owns its opening side even if its midpoint rounds to the cut.
  let low: number = 0;
  let high: number = phases.length - 1;
  while (low < high) {
    const mid: number = (low + high) >>> 1;
    if (start < phases[mid]!.interval.end) high = mid;
    else low = mid + 1;
  }
  return phases[low]!;
}

/** Numbers of the groups that holds connect, together. */
function joinGroups(
  count: number,
  holds: readonly IMassGroup.IHold[],
): readonly (readonly number[])[] {
  const edges: [number, number][] = holds.map(({ a, b }) => [a, b]);
  const component: readonly number[] = AutoMovieGeometryDependency.group(
    count,
    edges,
  );
  const byRoot: Map<number, number[]> = new Map();
  for (let index: number = 0; index < count; ++index) {
    const root: number = component[index]!;
    let list: number[] | undefined = byRoot.get(root);
    if (list === undefined) {
      list = [];
      byRoot.set(root, list);
    }
    list.push(index);
  }
  return Array.from(byRoot.values());
}
