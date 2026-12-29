import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedMass,
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IWrench } from "../motion-measuring/IWrench";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IMassBurden } from "./IMassBurden";
import type { IMassCourse } from "./IMassCourse";
import type { IMassLaid } from "./IMassLaid";
import type { IMassWorld } from "./IMassWorld";
import { joinSeconds } from "./joinSeconds";
import { layMassCourse } from "./layMassCourse";
import { prepareBoundedSupportSolver } from "./prepareBoundedSupportSolver";
import { prepareLevelFrame } from "./prepareLevelFrame";
import { prepareMassBearers } from "./prepareMassBearers";
import { readInstants } from "./readInstants";
import { readMassCourses } from "./readMassCourses";
import { readVectorCurve } from "./readVectorCurve";
import { settleMassHolds } from "./settleMassHolds";
import { tellMass } from "./tellMass";
import { tellUnknownAxles } from "./tellUnknownAxles";
import { wantDepartures } from "./wantDepartures";
import { writeMassRecords } from "./writeMassRecords";

/** Rounding of a second that comes from a few sums. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Share of the tolerance of the scene within which two places are one. To take the one for the
 * other moves a contact by a thousandth of the miss that the scene allows, at any size of it.
 */
const CLOSE: number = 1e-3;

const NONE: Vector = { x: 0, y: 0, z: 0 };

/**
 * Move groups of bodies.
 *
 * Those with contacts are laid first, with the weight of what they carry, and then those that are
 * carried go with their bearers. The loads are written the other way round, from the carried ones
 * down, so that each bearer gets what the movement of its burden asks for.
 */
export function moveCommonMasses(
  { gravity, groups, holds: stated, tolerance }: AutoMovieKinematicsMassMovement.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IAnswer, AutoMovieKinematicsMassMovement.IAnswer> {
  const findings: StagedFinding[] = [];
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
  const fall: number = V.length(gravity);
  const latest: number = Math.max(
    1,
    ...groups.flatMap(({ phases }) => phases.map(({ interval }) =>
      Math.max(Math.abs(interval.start), Math.abs(interval.end)),
    )),
  );
  const near: number = ROUNDING * latest;
  let solver: ReturnType<typeof prepareBoundedSupportSolver> | undefined;
  const search: ReturnType<typeof prepareBoundedSupportSolver>["search"] = (...args) => {
    solver ??= prepareBoundedSupportSolver();
    return solver.search(...args);
  };
  const shared = {
    search,
    frame: prepareLevelFrame(
      fall > 0 ? V.scale(gravity, -1 / fall) : { x: 0, y: 1, z: 0 },
    ),
    gravity,
    fall,
    tolerance,
    near,
    close: CLOSE * tolerance,
  };
  // The precision of a second difference belongs to the places it subtracts.
  // A remote group must not remove knots from a nearby one.
  const worlds = groups.map(({ start, end }, group): IMassWorld => {
    const size = Math.max(1, V.length(start.centre), end ? V.length(end.centre) : 0);
    const reported = new Set<number>();
    return {
      ...shared,
      fine: fall > 0 ? Math.max(near, size * Math.sqrt((12 * Number.EPSILON) / (tolerance * fall))) : near,
      unresolvedMoment: (from, to, parts) => {
        findings.push(tellMass("undecided", from, "An applied moment within the distance budget",
          `Group ${group} needs ${parts} subintervals from ${from} to ${to} s to bound its moment. The available samples cannot certify it.`,
          "Split the motion or move its times closer to zero."));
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
  const courses: readonly (IMassCourse | null)[] = readMassCourses(
    groups,
    holds,
    moves,
    shared,
    findings,
  );
  const graph = holds.length ? prepareMassBearers(courses) : null;
  const laid: (IMassLaid | undefined)[] = groups.map(() => undefined);
  const written: IAutoMovieResolvedMass[][] = groups.map(() => []);
  const followers = groups.map((): number[] => []);
  const waiting = groups.map((_, group) => {
    const leaders = new Set<number>();
    if (graph)
      for (const { begin, holders } of courses[group]?.stretches ?? [])
        if (holders.length)
          for (const one of graph(begin).bearers[group]!) leaders.add(one);
    for (const one of leaders) followers[one]!.push(group);
    return leaders.size;
  });
  const ready = waiting.flatMap((count, group) =>
    count || !courses[group] ? [] : [group],
  );
  for (const group of ready) {
    laid[group] = place(group);
    for (const one of followers[group]!)
      if (--waiting[one]! === 0) ready.push(one);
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
        const depth = graph!(begin).depth[group]!;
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
    const asked = courses[group]!;
    const stretches = !graph
      ? asked.stretches
      : asked.stretches.map((one) =>
          one.source.contacts.length || !one.holders.length
            ? one
            : { ...one, holders: graph(one.begin).bearers[group]! },
        );
    const { wants, departures } = wantDepartures({ ...asked, stretches }, world.near, world.fall);
    const course: IMassCourse = {
      ...asked,
      stretches,
      wants: [...wants, ...departures],
    };
    if (!graph) return layMassCourse(course, world, laid, () => []);
    return layMassCourse(
      course,
      world,
      laid,
      (second, side, centre) =>
        graph(second, side).burdens[group]!.map((one) =>
          weigh(one, group, second, side, centre),
        ),
    );
  }

  if (!graph) {
    for (const group of ready) {
      const world = worlds[group]!;
      const own = laid[group]!;
      const seconds = joinSeconds(
        own.stated,
        own.seconds,
        world.near,
        world.fine,
      );
      written[group] = [...writeMassRecords(
        groups[group]!.bodies, courses[group]!.stretches, { ...own, seconds }, world,
        () => ({ force: NONE, moment: NONE }), readInstants(seconds, own.seconds, world.fine),
      )];
    }
  } else {
    // A load travels in the opposite direction, independently in each
    // interval. A bearer can have more cuts than the group that it holds.
    const tasks = courses.flatMap((course, group) => course?.stretches.map((
      stretch,
      index,
    ) =>
      ({ group, index, stretch, depth: graph(stretch.begin).depth[group]! })) ?? []);
    for (
      const { group, index, stretch } of
      tasks.sort((a, b) => b.depth - a.depth)
    ) {
      const world = worlds[group]!;
      const { begin, end } = stretch;
      const own = laid[group]!;
      const stated = [begin, ...inside(own.stated, begin, end), end];
      const all = [begin, ...inside(own.seconds, begin, end), end];
      for (const other of graph(begin).burdens[group]!) {
        for (const second of inside(laid[other]!.stated, begin, end))
          stated.push(second);
        const records = written[other]!;
        const stretches = courses[other]!.stretches;
        for (
          let i = indexAt(other, begin, "right");
          i < stretches.length && stretches[i]!.begin < end;
          ++i
        )
          for (const second of inside(records[i]!.centre.times, begin, end))
            all.push(second);
      }
      const seconds = joinSeconds(stated, all, world.near, world.fine);
      written[group]![index] = writeMassRecords(
        groups[group]!.bodies, [stretch], { ...own, seconds }, world,
        (second, side, centre) => press(group, second, side, centre),
        readInstants(seconds, all, world.fine),
      )[0]!;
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

  let byGroup: Map<number, AutoMovieKinematicsMassMovement.IHold[]> | undefined;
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
    const short: number = end ? V.distance(way.read(last, "left").place, end.place) : 0;
    if (short > tolerance)
      findings.push(tellMass("missed", short, "The place that is asked of the end", `Nothing bears group ${index} on its way to its end at ${last} s, so it goes as its speed and its weight carry it, and misses the place by ${Number(short.toPrecision(3))} m.`, "Give the flight another start, or a time that fits it."));
    const missed: readonly number[] = wants.map(({ second, along }) => {
      const at: Vector = way.read(second, "left").place;
      return Math.sqrt(along.reduce(
        (sum, { direction, place: wanted }) => {
          const difference: number = wanted - V.dot(direction, at);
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
    centre: Vector,
  ): IMassBurden {
    const { base, start, stretches }: IMassCourse = courses[group]!;
    const isAlways = graph!(stretches[0]!.begin).bearers[group]!.includes(
      bearer,
    );
    const { bearers, mass } = graph!(second, side);
    return {
      force: { x: 0, y: -mass[group]! * fall / bearers[group]!.length, z: 0 },
      place: base
        ? shared.frame.enter(readVectorCurve(base, second, side))
        : isAlways
          ? V.add(centre, V.subtract(start.place, courses[bearer]!.start.place))
          : null,
    };
  }

  /** What the movement of all that a group carries lays on it, about a centre in the world. */
  function press(
    group: number,
    second: number,
    side: AutoMovieCompilerSide,
    centre: Vector,
  ): IWrench {
    let [force, moment]: [Vector, Vector] = [NONE, NONE];
    const { burdens, bearers } = graph!(second, side);
    for (const one of burdens[group]!) {
      const record = written[one]![indexAt(one, second, side)]!;
      if (!record.load) continue;
      const share: number = -1 / bearers[one]!.length;
      const push: Vector = readVectorCurve(record.load.force, second, side);
      const arm: Vector = V.subtract(
        readVectorCurve(record.centre, second, side),
        centre,
      );
      force = V.addScaled(force, push, share);
      moment = V.addScaled(
        moment,
        V.add(readVectorCurve(record.load.moment, second, side), V.cross(arm, push)),
        share,
      );
    }
    return { force, moment };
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
    if (!byGroup && holds.length) {
      byGroup = new Map();
      for (const hold of holds)
        for (const owner of [hold.a, hold.b]) {
          const rows = byGroup.get(owner);
          if (rows) rows.push(hold);
          else byGroup.set(owner, [hold]);
          if (hold.a === hold.b) break;
        }
    }
    for (const { relation, interval } of byGroup?.get(group) ?? [])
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
