import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedMass,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IMassBurden } from "./IMassBurden";
import type { IMassCourse } from "./IMassCourse";
import type { IMassLaid } from "./IMassLaid";
import type { IMassWorld } from "./IMassWorld";
import type { appliedTerms } from "./appliedTerms";
import { checkMassReach } from "./checkMassReach";
import { joinSeconds } from "./joinSeconds";
import { layMassCourse } from "./layMassCourse";
import { prepareBoundedSupportSolver } from "./prepareBoundedSupportSolver";
import { prepareLevelFrame } from "./prepareLevelFrame";
import type { prepareMassBearers } from "./prepareMassBearers";
import { prepareMassConnections } from "./prepareMassConnections";
import { prepareMassTransfer } from "./prepareMassTransfer";
import { readInstants } from "./readInstants";
import { readMassCourses } from "./readMassCourses";
import { readVectorCurve } from "./readVectorCurve";
import { settleMassHolds } from "./settleMassHolds";
import { tellMass } from "./tellMass";
import { tellUnknownAxles } from "./tellUnknownAxles";
import { wantDepartures } from "./wantDepartures";
import { writeMassRecords } from "./writeMassRecords";

/**
 * Share of the tolerance of the scene within which two places are one. To take the one for the
 * other moves a contact by a thousandth of the miss that the scene allows, at any size of it.
 */
const CLOSE: number = 1e-3;

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Move groups of bodies.
 *
 * Those with contacts are laid first, with the weight of what they carry, and then those that are
 * carried go with their bearers. The loads are written the other way round, from the carried ones
 * down, so that each bearer gets what the movement of its burden asks for.
 *
 * @param work Charged the phases, wishes and holds before they are read, and each course, support search and record
 *   before it is made. It goes to every part in the world of its group.
 */
export function moveCommonMasses(
  { gravity, groups, holds: stated, tolerance }: AutoMovieKinematicsMassMovement.IProps,
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IAnswer, AutoMovieKinematicsMassMovement.IAnswer> {
  const findings: StagedFinding[] = [];
  work?.debit("dependencies", groups.reduce((sum, { phases, wishes }) => sum + phases.length + wishes.length, stated.length));
  const moves: readonly boolean[] = groups.map(({ phases }, group) => {
    const light = phases.find(({ mass }) => mass <= 0);
    if (!light && phases.some(({ interval }) => interval.end > interval.start))
      return true;
    findings.push(
      light
        ? tellMass("range", light.mass, "A mass above 0 kilograms", `The bodies of phase ${light.phase} have no mass, so no weight tells how group ${group} moves. It has no movement.`, "State the masses of the links of the rig.", phases.indexOf(light))
        : tellMass("reference", group, "A phase with a length", `Group ${group} has no phase with a length, so there is no time in which it could move. It has no movement.`, "Give the group the phases of the stretch."),
    );
    return false;
  });
  const holds: readonly AutoMovieKinematicsMassMovement.IHold[] = settleMassHolds(
    groups,
    stated,
    moves,
    findings,
  );
  const fall: number = AutoMovieGeometryVector3.length(gravity);
  const connections = prepareMassConnections(groups, holds);
  let solver: ReturnType<typeof prepareBoundedSupportSolver> | undefined;
  const search: ReturnType<typeof prepareBoundedSupportSolver>["search"] = (...args) => {
    solver ??= prepareBoundedSupportSolver();
    if (!work) return solver.search(...args);
    // Its program has the rows and the unknowns of every corner.
    const corners: number = args[0].contacts.reduce((sum, one) => sum + one.corners.length, 1);
    work.debit("operations", corners);
    const reach = solver.search(...args);
    return (x, z) => {
      work.debit("attempts");
      work.debit("operations", corners);
      return reach(x, z);
    };
  };
  const shared = {
    search,
    ...(work && { work }),
    frame: prepareLevelFrame(
      fall > 0 ? AutoMovieGeometryVector3.scale(gravity, -1 / fall) : { x: 0, y: 1, z: 0 },
    ),
    gravity,
    fall,
    tolerance,
    close: CLOSE * tolerance,
  };
  // The precision of a second difference belongs to the places it subtracts.
  // A remote group must not remove knots from a nearby one.
  const worlds = groups.map(({ start, end }, group): IMassWorld => {
    const { near } = connections[group]!;
    const size = Math.max(1, AutoMovieGeometryVector3.length(start.centre), end ? AutoMovieGeometryVector3.length(end.centre) : 0);
    const reported = new Set<number>();
    return {
      ...shared,
      ownedFrame: shared.frame,
      near,
      fine: fall > 0 ? Math.max(near, size * Math.sqrt((12 * Number.EPSILON) / (tolerance * fall))) : near,
      unresolvedLift: (second) => {
        findings.push(tellMass("undecided", second, "A common lift for pressure and reach",
          `Group ${group} changed its lift at ${second} s after pressure was fitted.`,
          "Give the supporting chain room to reach the requested height."));
      },
      unresolvedMoment: (from, to, parts, lift, error) => {
        findings.push(tellMass("undecided", from, "An applied moment within the distance budget",
          // An open count means no positive pressure allowance could be certified.
          parts < Infinity
            ? `Group ${group} needs ${parts} subintervals from ${from} to ${to} s to bound its moment. The available samples cannot certify it.`
            : `Group ${group} has a lower lift bound of ${lift} N and a moment error bound of ${error} Nm from ${from} to ${to} s.`,
          "Split the motion at changes of support or refine the carried load."));
      },
      unresolvedPressure: (second) => {
        findings.push(tellMass("undecided", second, "A recordable pressure interval",
          `Group ${group} cannot fit the required pressure samples on the available clock or within the subdivision budget at ${second} s.`,
          "Reduce the applied moment or move the time origin closer to this interval."));
      },
      unresolvedArc: (second) => {
        if (reported.has(second)) return;
        reported.add(second);
        findings.push(tellMass("undecided", second, "A smooth supported swing arc",
          `Group ${group} cannot bound the hanging radius throughout the swing at ${second} s.`,
          "Check that the pivot continues to bear the mass and leaves room for the swing."));
      },
      unresolvedSwing: (from, to, interval) => {
        if (reported.has(from)) return;
        reported.add(from);
        findings.push(tellMass("range", interval, "Distinct consecutive swing samples",
          `Group ${group} swings from ${from} to ${to} s too quickly for this clock. Only distinguishable samples are kept.`,
          "Move the start closer to zero or lengthen the pendulum."));
      },
    };
  });
  const courses = readMassCourses(
    groups,
    holds,
    moves,
    shared,
    findings,
    connections,
  );
  const laid: (IMassLaid | undefined)[] = groups.map(() => undefined);
  // Reversing holds change the available leaders, never a flight's wishes.
  const plans = courses.map((course, group) => {
    if (!course || course.base || !course.wants.length ||
      !course.stretches.some((one, i) => one.law === "free" && course.stretches[i - 1]?.law === "borne"))
      return course;
    const { wants, departures } = wantDepartures(course, worlds[group]!.near, fall);
    return { ...course, wants: [...wants, ...departures] };
  });
  const written: IAutoMovieResolvedMass[][] = groups.map(() => []);
  // Only a continuous, unchanged carrying arrangement preserves the
  // initial arm. A release, join or reassignment starts a new relation.
  const carriedUntil = courses.map((course) => {
    if (!course || course.base) return null;
    const first = course.stretches[0]!;
    if (first.source.contacts.length || !first.holders.length) return null;
    let until = first.end;
    for (let i = 1; i < course.stretches.length; ++i) {
      const next = course.stretches[i]!;
      if (next.begin !== until || next.joins.length || next.source.contacts.length ||
          next.holders.length !== first.holders.length ||
          next.holders.some((group, index) => first.holders[index] !== group)) break;
      until = next.end;
    }
    return { from: first.begin, until, holders: first.holders };
  });
  const followers = groups.map((): number[] => []);
  const waiting = groups.map((_, group) => {
    const leaders = new Set<number>();
    for (const { source, holders } of courses[group]?.stretches ?? [])
      if (!source.contacts.length)
        for (const one of holders) leaders.add(one);
    for (const one of leaders) followers[one]!.push(group);
    return leaders.size;
  });
  const ready = waiting.flatMap((count, group) =>
    count || !courses[group] ? [] : [group],
  );
  for (const group of ready) {
    laid[group] = place(group);
    for (const one of followers[group]!) {
      --waiting[one]!;
      if (waiting[one] === 0) ready.push(one);
    }
  }

  // When the direction changes, neither whole course comes first. Lay the
  // independent movement of each, then carry it in time order, from the
  // nearest support out. All groups at a depth read the same earlier ways.
  const changing = courses.flatMap((course, group) =>
    !course || laid[group] ? [] : [group],
  );
  if (changing.length) {
    const first = changing.map(place);
    changing.forEach((group, i) => {
      laid[group] = first[i]!;
    });
    const turns = new Map<number, Map<number, Set<number>>>();
    for (const group of changing)
      for (const { begin } of courses[group]!.stretches) {
        const depth = courses[group]!.graph!(begin).depth[group]!;
        if (depth === 0 || depth === Infinity) continue;
        const levels = turns.get(begin) ?? new Map<number, Set<number>>();
        const layer = levels.get(depth) ?? new Set<number>();
        layer.add(group);
        levels.set(depth, layer);
        turns.set(begin, levels);
      }
    for (const [, levels] of [...turns].sort(([a], [b]) => a - b))
      for (const [, layer] of [...levels].sort(([a], [b]) => a - b)) {
        const ways = [...layer].map(place);
        let index = 0;
        for (const group of layer) laid[group] = ways[index++]!;
      }
  }

  function place(group: number): IMassLaid {
    const world = worlds[group]!;
    const course = plans[group]!;
    const { graph } = course;
    if (!graph) return layMassCourse(course, world, laid, () => []);
    return layMassCourse(
      course,
      world,
      laid,
      (second, side, centre) => {
        const active = graph(second, side);
        return active.burdens[group]!.map((one) =>
          weigh(one, group, second, side, centre, active),
        );
      },
    );
  }

  // A reversal may replace a whole preliminary course. Only the adopted law counts.
  for (const [group, course] of laid.entries()) {
    if (course?.unsettled === undefined) continue;
    findings.push(tellMass("undecided", course.unsettled, "Converged pressure under a changing lift",
      `Group ${group} could not bound the change of its pressure solution across the piece starting at ${course.unsettled} s.`,
      "Spread the change of lift over a longer interval or reduce the change in height."));
  }

  for (const group of ready)
    if (!courses[group]!.graph) {
      const world = worlds[group]!;
      const own = laid[group]!;
      const seconds = own.joined ?? joinSeconds(
        own.required ? [...own.stated, ...own.required] : own.stated,
        own.seconds,
        world.near,
        world.fine,
      );
      written[group] = [...writeMassRecords(
        groups[group]!.bodies, courses[group]!.stretches, { ...own, seconds }, world,
        () => ({ force: NONE, moment: NONE }),
        own.turns && readInstants(seconds, own.turns, world.fine),
      )];
    }
  if (holds.length) {
    // A load travels in the opposite direction, independently in each
    // interval. A bearer can have more cuts than the group that it holds.
    const errors = new Map<IAutoMovieResolvedMass, number>();
    const tasks = courses.flatMap((course, group) => {
      if (!course?.graph) return [];
      const { graph } = course;
      return course.stretches.map((stretch, index) => {
        const first = graph(stretch.begin);
        return { group, index, stretch, graph, first, depth: first.depth[group]! };
      });
    });
    for (
      const { group, index, stretch, graph, first } of
      tasks.sort((a, b) => b.depth - a.depth)
    ) {
      const world = worlds[group]!;
      const { begin, end } = stretch;
      const own = laid[group]!;
      const stated = [begin, ...inside(own.stated, begin, end), end];
      if (own.required) stated.push(...inside(own.required, begin, end));
      const all = [begin, ...inside(own.seconds, begin, end), end];
      const transfers: appliedTerms.ITransfer[] = [];
      for (const other of first.burdens[group]!) {
        for (const second of inside(laid[other]!.stated, begin, end))
          stated.push(second);
        const records = written[other]!;
        const stretches = courses[other]!.stretches;
        for (
          let i = indexAt(other, begin, "right");
          i < stretches.length && stretches[i]!.begin < end;
          ++i
        ) {
          const record = records[i]!;
          if (record.load) transfers.push({ record, share: 1 / first.bearers[other]!.length });
          for (const second of inside(record.centre.times, begin, end))
            all.push(second);
        }
      }
      const seconds = joinSeconds(stated, all, world.near, world.fine);
      // A removed child cut can hide a change of polynomial inside
      // the bearer's cubic. The smooth-span estimate cannot cover it.
      if (transfers.length) {
        const kept = new Set(seconds);
        for (const { record } of transfers) {
          const lost = inside(record.centre.times, begin, end).find((t) => !kept.has(t));
          if (lost === undefined) continue;
          findings.push(tellMass("undecided", lost, "A common interval for the transferred load",
            `Group ${group} cannot resolve a carried load change at ${lost} s from the adjacent cuts.`,
            "Move the adjacent changes farther apart or give them the same time."));
          break;
        }
      }
      written[group]![index] = writeMassRecords(
        groups[group]!.bodies, [stretch], { ...own, seconds }, world,
        prepareMassTransfer(
          group, stretch, graph,
          (one, second, side) => written[one]![indexAt(one, second, side)]!,
          first,
          transfers,
        ),
        own.turns && readInstants(seconds, inside(own.turns, begin, end), world.fine),
        transfers,
        errors,
      )[0]!;
    }
  }

  // Flight smoothing and the final pressure fit can move the centre
  // between two reachable keys. Check the very cubics returned to callers.
  for (const [group, records] of written.entries())
    for (const [index, record] of records.entries()) {
      const stretch = courses[group]!.stretches[index]!;
      if (stretch.law !== "borne" || !stretch.source.reaches) continue;
      for (const reach of stretch.source.reaches) {
        const at = checkMassReach(record.centre, reach, worlds[group]!);
        if (at === undefined) continue;
        findings.push(tellMass("undecided", at, "A recorded centre within the supporting chain's reach",
          `Group ${group} could not keep the centre within reach of ${reach.span} m near ${at} s.`,
          "Move the contact closer or allow the centre more room to descend.", record.phase));
        break;
      }
    }

  function indexAt(
    group: number,
    second: number,
    side: AutoMovieCompilerSide,
  ): number {
    const { stretches } = courses[group]!;
    let low = 0;
    let high = stretches.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      const { end } = stretches[mid]!;
      if (end < second || (end === second && side === "right")) low = mid + 1;
      else high = mid;
    }
    return Math.min(low, stretches.length - 1);
  }

  const answers = groups.map((
    group,
    index,
  ): AutoMovieKinematicsMassMovement.IMovement => {
    const way: IMassLaid | undefined = laid[index];
    const masses: readonly IAutoMovieResolvedMass[] = written[index]!;
    if (!way) return {
      masses,
      missed: new Float64Array(group.wishes.length).fill(Infinity),
      held: group.wishes.map(() => new Int32Array()),
    };
    findings.push(...tellUnknownAxles(group, masses, fall));
    const { stretches, wants, end }: IMassCourse = courses[index]!;
    const last: number = stretches[stretches.length - 1]!.end;
    // A retained flight edge or a merged knot can differ from the preview.
    // Measure every wish on the same inward cubic the reader receives.
    const places = new Map<number, IAutoMovieVector3>();
    const recorded = (second: number): IAutoMovieVector3 => {
      const known = places.get(second);
      if (known) return known;
      const record = masses[indexAt(index, second, "left")]!;
      const point = shared.frame.enter(readVectorCurve(record.centre, second, "left"));
      places.set(second, point);
      return point;
    };
    const short: number = end ? AutoMovieGeometryVector3.distance(recorded(last), end.place) : 0;
    if (short > tolerance)
      findings.push(tellMass("missed", short, "The place that is asked of the end", `Nothing bears group ${index} on its way to its end at ${last} s, so it goes as its speed and its weight carry it, and misses the place by ${Number(short.toPrecision(3))} m.`, "Give the flight another start, or a time that fits it."));
    const missed: readonly number[] = wants.map(({ second, along }) => {
      const at: IAutoMovieVector3 = recorded(second);
      return Math.sqrt(along.reduce(
        (sum, { direction, place: wanted }) => {
          const difference: number = wanted - AutoMovieGeometryVector3.dot(direction, at);
          return sum + difference * difference;
        },
        0,
      ));
    });
    return {
      masses,
      missed: Float64Array.from(missed),
      held: wants.map(({ second }, number) => (missed[number]! > tolerance
        ? listHeld(index, second)
        : new Int32Array())),
    };
  });
  return answerWith({ groups: answers }, findings);

  /** What a carried group lays on one of its bearers while only its weight is known. */
  function weigh(
    group: number,
    bearer: number,
    second: number,
    side: AutoMovieCompilerSide,
    centre: IAutoMovieVector3,
    { bearers, mass }: ReturnType<ReturnType<typeof prepareMassBearers>>,
  ): IMassBurden {
    const { base, start } = courses[group]!;
    const initial = carriedUntil[group];
    const follows = initial && initial.holders.includes(bearer) &&
      courses[bearer]!.stretches[0]!.begin === initial.from &&
      (second < initial.until || (second === initial.until && side === "left"));
    return {
      force: { x: 0, y: -mass[group]! * fall / bearers[group]!.length, z: 0 },
      place: base
        ? shared.frame.enter(readVectorCurve(base, second, side))
        : follows
          ? AutoMovieGeometryVector3.add(centre, AutoMovieGeometryVector3.subtract(start.place, courses[bearer]!.start.place))
          : null,
    };
  }

  /** The relations that bear and hold a group at a second. */
  function listHeld(group: number, second: number): Int32Array {
    const { stretches }: IMassCourse = courses[group]!;
    const relations = new Set<number>();
    for (let i = indexAt(group, second, "left"); i >= 0 && i < stretches.length; ++i) {
      const { begin, end, source } = stretches[i]!;
      if (begin > second) break;
      if (end >= second)
        for (const { at } of source.contacts) relations.add(at.relation);
    }
    for (const { relation, interval } of connections[group]!.holds)
      if (interval.start <= second && second <= interval.end) relations.add(relation);
    return Int32Array.from(relations);
  }
}

/** Sorted knots strictly inside one stretch. */
function inside(
  times: ArrayLike<number>,
  begin: number,
  end: number,
): number[] {
  let low = 0;
  let high = times.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (times[mid]! <= begin) low = mid + 1;
    else high = mid;
  }
  const found: number[] = [];
  while (low < times.length && times[low]! < end) found.push(times[low++]!);
  return found;
}
