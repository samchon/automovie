import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IGroupHold } from "./IGroupHold";
import type { ILevelContact } from "./ILevelContact";
import type { ILevelFrame } from "./ILevelFrame";
import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelHold } from "./ILevelHold";
import type { ILevelPhase } from "./ILevelPhase";
import type { ILevelWish } from "./ILevelWish";
import { dropLightSupports } from "./dropLightSupports";
import { easeMass } from "./easeMass";
import { enterMassWish } from "./enterMassWish";
import { prepareLevelFrame } from "./prepareLevelFrame";
import { takeContactCurves } from "./takeContactCurves";
import { tellMass } from "./tellMass";

/** Rounding of a second that comes from a few sums. */
const ROUNDING: number = 64 * Number.EPSILON;

const NONE: Vector = { x: 0, y: 0, z: 0 };

/**
 * Turn a group so that y points against the weight, and tell which form can move it.
 *
 * Where a hold begins or ends inside a phase the phase is cut, so that the same things act
 * all through each part. What joins and pushes acts at the begin of the first part alone.
 *
 * The place where the whole load presses decides the movement when the contacts of each
 * phase lie on one level and push up from it, or when one point alone bears in every
 * direction, and when nothing holds, pulls, turns, slides, rolls on an axle or moves along, and
 * no load changes. Everything else needs the whole force and the whole moment.
 *
 * What is asked against itself is read as near as it can be, and told: a phase without a
 * length is left out, and what joins and pushes in it does so in the next one. A wish outside
 * the phases is asked at their nearest second. A contact without a friction does not slip.
 *
 * @param group One with a phase that has a length, and with a mass in each.
 * @param holds Those that act on this group.
 */
export function readMassGroup(
  group: AutoMovieKinematicsMassMovement.IGroup,
  gravity: Vector,
  tolerance: number,
  holds: readonly IGroupHold[],
  findings: StagedFinding[],
): ILevelGroup {
  const real: { readonly asked: AutoMovieKinematicsMassMovement.IPhase; readonly index: number }[] = [];
  let carried: Pick<AutoMovieKinematicsMassMovement.IPhase, "joins" | "pushes"> = {};
  for (const [index, asked] of group.phases.entries()) {
    const joins = [...(carried.joins ?? []), ...(asked.joins ?? [])];
    const pushes = [...(carried.pushes ?? []), ...(asked.pushes ?? [])];
    const { start, end } = asked.interval;
    if (end > start) {
      real.push({
        index,
        asked: {
          ...asked,
          joins,
          pushes,
          contacts: asked.contacts.map(
            (contact) => (contact.at.normal && contact.at.friction === null
              ? { ...contact, at: { ...contact.at, friction: Infinity } }
              : contact),
          ),
        },
      });
      carried = {};
      continue;
    }
    carried = { joins, pushes };
    findings.push(
      tellMass(
        "range",
        [start, end],
        "An end behind the begin",
        `The phase ${asked.phase} has no length, so it is left out.`,
        "Give it a length.",
      ),
    );
  }
  const [initial, final] = [real[0]!.asked, real[real.length - 1]!.asked];
  for (const { phase, contacts } of group.phases) for (
    const { at: { relation, normal, friction } } of
    contacts
  )
    if (normal && friction === null)
      findings.push(tellMass("missing", relation, "A coefficient of friction", `Relation ${relation} states no friction in phase ${phase}. It counts as one that never slips.`, "State the friction of the relation, or the materials of both sites."));
  const fall: number = V.length(gravity);
  const up: Vector = fall > 0
    ? V.scale(gravity, -1 / fall)
    : { x: 0, y: 1, z: 0 };
  const turn: ILevelFrame = prepareLevelFrame(up);
  const below: Vector = turn.enter(group.start.centre);
  const set: ILevelFrame = {
    enter: (place) => {
      const { x, y, z } = turn.enter(place);
      return { x: x - below.x, y, z: z - below.z };
    },
    leave: ({ x, y, z }) => turn.leave({ x: x + below.x, y, z: z + below.z }),
  };

  const wishes: readonly ILevelWish[] = group.wishes.map((wish) => {
    const second: number = Math.min(Math.max(wish.second, initial.interval.start), final.interval.end);
    if (second !== wish.second)
      findings.push(tellMass("range", wish.second, "A second inside the phases", `Statement ${wish.statement} wants a place at ${wish.second} s, outside the phases. It is asked at ${second} s.`, "Ask for the phases that contain the second."));
    return enterMassWish({ ...wish, second }, turn, set);
  });

  const near: number = ROUNDING *
    Math.max(1, Math.abs(initial.interval.start), Math.abs(final.interval.end));
  const seconds: readonly number[] = holds.flatMap(({ hold: { interval } }) => [interval.start, interval.end]).sort(
    (a, b) => a - b,
  );
  const phases: ILevelPhase[] = real.flatMap(({ asked, index }) => {
    const { start, end } = asked.interval;
    const cuts: number[] = [start];
    for (const second of seconds)
      if (
      second > cuts[cuts.length - 1]! + near && second < end - near
    )
      cuts.push(second);
    return cuts.map((begin, part): ILevelPhase => {
      const interval = { start: begin, end: cuts[part + 1] ?? end };
      const source: AutoMovieKinematicsMassMovement.IPhase = part
        ? { ...asked, interval, joins: [], pushes: [] }
        : { ...asked, interval };
      const middle: number = (interval.start + interval.end) / 2;
      const contacts: readonly ILevelContact[] = source.contacts.map(
        ({ at, moves, ...forces }) => ({
          ...at,
          ...takeContactCurves(forces),
          corners: at.corners.map(set.enter),
          habit: at.habit && at.habit.map(set.enter),
          normal: at.normal && turn.enter(at.normal),
          moves: moves && moves.place,
          turns: moves && moves.attitude,
        }),
      );
      const joins = (source.joins ?? []).map((join) => ({
        mass: join.mass,
        centre: set.enter(join.centre),
        velocity: turn.enter(join.velocity),
        acceleration: turn.enter(join.acceleration),
        turning: turn.enter(join.turning),
      }));
      const own: readonly ILevelHold[] = holds.filter(({ hold }) => hold.interval.start < middle && hold.interval.end > middle).map(
        ({ number, side, hold }) => ({
          number,
          side,
          relation: hold.relation,
          at: hold.at,
          turns: hold.turns,
          most: hold.most,
          fades: [
            hold.interval.start > initial.interval.start + near && Math.abs(hold.interval.start - begin) <= near,
            hold.interval.end < final.interval.end - near && Math.abs(hold.interval.end - interval.end) <= near,
          ],
        }),
      );
      const resists: ILevelPhase["resists"] = source.carried
        ? turnResistance(source.carried, turn)
        : null;
      return {
        source,
        index,
        contacts,
        holds: own,
        joins,
        resists,
        bears: contacts.length + own.length > 0,
        pushed: easeMass(
          source.mass,
          resists,
          turn.enter(
            (source.pushes ?? []).reduce(
              (sum, { impulse }) => V.add(sum, impulse),
              NONE,
            ),
          ),
        ),
        kept: 1 - joins.reduce((sum, { mass }) => sum + mass, 0) / source.mass,
      };
    });
  });

  let pressed: boolean = !holds.length && real.length === group.phases.length && phases.every((
    { contacts, resists },
  ) => !resists && contacts.every((
    { normal, corners, pull, turns, load, slid, passed },
  ) =>
    !turns && !load && !slid.length && !passed && (normal ? !pull : contacts.length === 1 && corners.length === 1)));
  let borne: readonly (readonly ILevelContact[])[] = phases.map(
    ({ contacts }) => contacts,
  );
  if (pressed) {
    const dropped: readonly (readonly ILevelContact[])[] = dropLightSupports(
      phases,
      fall,
      tolerance,
    );
    pressed = dropped.every((contacts) => {
      const heights: readonly number[] = contacts.flatMap(({ corners }) => corners.map((
        { y },
      ) => y));
      return Math.max(...heights) - Math.min(...heights) <= tolerance;
    });
    if (pressed) borne = dropped;
  }

  function enterState(
    { centre, velocity, turning, acceleration }: AutoMovieKinematicsMassMovement.IState,
  ): AutoMovieKinematicsMassMovement.IState {
    return {
      centre: set.enter(centre),
      velocity: turn.enter(velocity),
      turning: turning && turn.enter(turning),
      acceleration: acceleration && turn.enter(acceleration),
    };
  }
  return {
    turn,
    set,
    pressed,
    gravity: fall,
    start: enterState(group.start),
    end: group.end && enterState(group.end),
    wishes,
    phases: phases.map((phase, index) => ({
      ...phase,
      contacts: borne[index]!,
    })),
    base: group.base ?? null,
    repeats: group.repeats ?? null,
  };
}

/** Turn a symmetric matrix into level axes. */
function turnResistance(
  carried: Float64Array,
  { enter, leave }: ILevelFrame,
): readonly (readonly number[])[] {
  const [a, b, c]: readonly Vector[] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }].map((
    axis,
  ) => {
    const { x, y, z }: Vector = leave(axis);
    const row = (number: number): number => carried[3 * number]! * x + carried[3 * number + 1]! * y + carried[3 * number + 2]! * z;
    return enter({ x: row(0), y: row(1), z: row(2) });
  });
  return [
    [a!.x, b!.x, c!.x],
    [a!.y, b!.y, c!.y],
    [a!.z, b!.z, c!.z],
  ];
}
