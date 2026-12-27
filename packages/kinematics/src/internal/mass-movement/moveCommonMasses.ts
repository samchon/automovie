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
    const light = phases.find(({ mass }) => !(mass > 0));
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
  /** Size of the places, which are read to a digit of it and stand no higher over their supports. */
  const size: number = Math.max(1, ...groups.flatMap(({ start, end }) => [start, ...(end ? [end] : [])].map(({ centre }) => V.length(centre))));
  const world: IMassWorld = {
    search: prepareBoundedSupportSolver().search,
    frame: prepareLevelFrame(
      fall > 0 ? V.scale(gravity, -1 / fall) : { x: 0, y: 1, z: 0 },
    ),
    gravity,
    fall,
    tolerance,
    near,
    // Two places that err by a digit give an acceleration that errs by 12 digits over the squared time. It moves the load by its share of the fall.
    fine: fall > 0 ? Math.max(near, size * Math.sqrt((12 * Number.EPSILON) / (tolerance * fall))) : near,
    close: CLOSE * tolerance,
  };
  const courses: readonly (IMassCourse | null)[] = readMassCourses(
    groups,
    holds,
    moves,
    world,
    findings,
  );
  const bearersOf = prepareMassBearers(courses);
  const EMPTY_NUMBERS: readonly number[] = [];
  const potentialBurdens: readonly (readonly number[])[] = groups.map((_, group) => {
    if (holds.length === 0) return EMPTY_NUMBERS;
    const found: number[] = [];
    for (let other: number = 0; other < courses.length; ++other) {
      const course = courses[other];
      if (!course) continue;
      if (course.stretches.some((stretch) => stretch.holders.includes(group)))
        found.push(other);
    }
    return found;
  });
  const burdensOf = (group: number, second: number): readonly number[] => {
    const candidates: readonly number[] = potentialBurdens[group]!;
    if (candidates.length === 0) return EMPTY_NUMBERS;
    const result: number[] = [];
    for (const other of candidates)
      if (bearersOf(other, second).includes(group)) result.push(other);
    return result;
  };

  // One that is carried at any second comes behind all that bear it.
  const order: number[] = [];
  const place = (group: number, asked: readonly number[]): void => {
    if (order.includes(group) || asked.includes(group)) return;
    for (const { begin, end } of courses[group]?.stretches ?? [])
      bearersOf(group, (begin + end) / 2).forEach((one) => place(one, [...asked, group]));
    if (courses[group]) order.push(group);
  };
  groups.forEach((_, group) => place(group, []));

  const laid: (IMassLaid | undefined)[] = groups.map(() => undefined);
  for (const group of order)
    laid[group] = layMassCourse(courses[group]!, world, laid, (second, _, centre) =>
      burdensOf(group, second).map((one) => weigh(one, group, second, centre)),
    );
  const written: (readonly IAutoMovieResolvedMass[])[] = groups.map(() => []);
  for (const group of [...order].reverse()) {
    const { stretches } = courses[group]!;
    const own: IMassLaid = laid[group]!;
    const carried = (named: "seconds" | "stated"): readonly number[] => stretches.flatMap(({ begin, end }) =>
      burdensOf(group, (begin + end) / 2).flatMap((one) =>
        laid[one]![named].filter((second) => begin < second && second < end),
      ),
    );
    const all: readonly number[] = [...own.seconds, ...carried("seconds")];
    const seconds: readonly number[] = joinSeconds([...own.stated, ...carried("stated")], all, world.near, world.fine);
    written[group] = writeMassRecords(
      groups[group]!.bodies,
      stretches,
      { read: own.read, seconds },
      world,
      (second, side, centre) => press(group, second, side, centre),
      readInstants(seconds, all, world.fine),
    );
  }

  const answers = groups.map((group, index): AutoMovieKinematicsMassMovement.IMovement => {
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
    centre: Vector,
  ): IMassBurden {
    const { base, start, stretches }: IMassCourse = courses[group]!;
    const isAlways: boolean = bearersOf(group, stretches[0]!.begin).includes(bearer);
    return {
      force: { x: 0, y: -loadOf(group, second) / bearersOf(group, second).length, z: 0 },
      place: base
        ? world.frame.enter(readVectorCurve(base, second, "right"))
        : isAlways
          ? V.add(centre, V.subtract(start.place, courses[bearer]!.start.place))
          : null,
    };
  }

  /** The weight of a group with all that it carries, newtons. */
  function loadOf(group: number, second: number): number {
    const { stretches }: IMassCourse = courses[group]!;
    const { source: { mass } } = (stretches.find(({ end }) => second <= end) ?? stretches[stretches.length - 1])!;
    return burdensOf(group, second).reduce(
      (sum, one) => sum + loadOf(one, second) / bearersOf(one, second).length,
      mass * fall,
    );
  }

  /** What the movement of all that a group carries lays on it, about a centre in the world. */
  function press(
    group: number,
    second: number,
    side: AutoMovieCompilerSide,
    centre: Vector,
  ): IWrench {
    let [force, moment]: [Vector, Vector] = [NONE, NONE];
    const beside: number = second + (side === "left" ? -2 : 2) * world.near;
    for (const one of burdensOf(group, beside)) {
      const record = written[one]!.find(({ interval: { start, end } }) => start <= beside && beside <= end);
      if (!record?.load) continue;
      const share: number = -1 / bearersOf(one, beside).length;
      const push: Vector = readVectorCurve(record.load.force, second, side);
      const arm: Vector = V.subtract(readVectorCurve(record.centre, second, side), centre);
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
    return Int32Array.from(new Set([
      ...stretches
        .filter(({ begin, end }) => begin <= second && second <= end)
        .flatMap(({ source: { contacts } }) => contacts.map(({ at: { relation } }) => relation)),
      ...holds
        .filter(({ a, b, interval: { start, end } }) => (a === group || b === group) && start <= second && second <= end)
        .map(({ relation }) => relation),
    ]));
  }
}
