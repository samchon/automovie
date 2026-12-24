import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieStagingResult, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelContact } from "./ILevelContact";
import type { ILevelFrame } from "./ILevelFrame";
import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelPhase } from "./ILevelPhase";
import type { ILevelWish } from "./ILevelWish";
import { MASS_MOVEMENT } from "./MASS_MOVEMENT";
import { dropLightSupports } from "./dropLightSupports";
import { enterMassWish } from "./enterMassWish";
import { prepareLevelFrame } from "./prepareLevelFrame";
import { refuseMass } from "./refuseMass";

type Refusal = Extract<IAutoMovieStagingResult<ILevelGroup>, { success: false }>;

/**
 * Turn a group so that y points against the weight, and test that it can be solved by
 * where it presses on one level plane.
 *
 * That form needs contacts of each phase on one level that push up from it, or one point
 * alone that bears in every direction. What needs more is refused with the field that
 * asks for it, all of it at once.
 */
export function readMassGroup(
  group: AutoMovieKinematicsMassMovement.IGroup,
  gravity: Vector,
  tolerance: number,
): IAutoMovieStagingResult<ILevelGroup> {
  const errors: Refusal["errors"][number][] = [];
  const phase = (number: number): string => `phase ${number}`;
  const general = (field: string, number: number, value: number | null, why: string): void => {
    errors.push(...refuseMass(MASS_MOVEMENT, "unsupported", value, "Contacts of a phase on one level plane that push up from it, or one point alone that bears", `\`${field}\` of ${phase(number)}: ${why}. Contacts of this kind are not implemented yet.`, `Declare ${phase(number)} without \`${field}\`, or wait for a version that has it.`).errors);
  };
  const fall: number = V.length(gravity);
  const up: Vector = fall > 0 ? V.scale(gravity, -1 / fall) : { x: 0, y: 1, z: 0 };
  const turn: ILevelFrame = prepareLevelFrame(up);
  const below: Vector = turn.enter(group.start.centre);
  const set: ILevelFrame = {
    enter: (place) => { const { x, y, z } = turn.enter(place); return { x: x - below.x, y, z: z - below.z }; },
    leave: ({ x, y, z }) => turn.leave({ x: x + below.x, y, z: z + below.z }),
  };

  const phases = group.phases.map((source) => ({
    source,
    joins: (source.joins ?? []).map((join) => ({
      mass: join.mass, centre: set.enter(join.centre), velocity: turn.enter(join.velocity),
      acceleration: turn.enter(join.acceleration), turning: turn.enter(join.turning),
    })),
    contacts: source.contacts.map(({ at, moves }): ILevelContact => ({
      ...at, corners: at.corners.map(set.enter), habit: at.habit && at.habit.map(set.enter),
      normal: at.normal && turn.enter(at.normal), moves: moves && moves.place,
    })),
  }));
  for (const { source, contacts } of phases) {
    const { phase: number, mass, interval } = source;
    if (mass <= 0) errors.push(...refuseMass(MASS_MOVEMENT, "range", mass, "A mass above 0 kilograms", `The bodies of ${phase(number)} have no mass, so no weight tells how they move.`, "State the masses of the links of the rig.").errors);
    if (interval.end <= interval.start) errors.push(...refuseMass(MASS_MOVEMENT, "range", [interval.start, interval.end], "An end behind the begin", `The ${phase(number)} has no length.`, "Leave the phase out, or give it a length.").errors);
    if (source.carried) general("carried", number, null, "a fluid moves along with the mass");
    for (const { relation, normal, friction, corners, pull } of contacts) {
      if (normal && friction === null) errors.push(...refuseMass(MASS_MOVEMENT, "missing", relation, "A coefficient of friction", `Relation ${relation} states no friction, so nothing is known of a push across it.`, "State the friction of the relation, or the materials of both sites.").errors);
      if (!normal && (contacts.length > 1 || corners.length > 1)) general("normal", number, relation, `relation ${relation} holds in every direction beside another place that bears`);
      if (normal && (pull ?? 0) > 0) general("pull", number, relation, `relation ${relation} can hold on`);
    }
    for (const { at, moves } of source.contacts) if (moves?.attitude) general("moves.attitude", number, at.relation, `relation ${at.relation} turns under the mass`);
  }
  if (errors.length) return { success: false, value: null, errors };

  const borne: readonly (readonly ILevelContact[])[] = dropLightSupports(phases, fall, tolerance);
  for (const [index, contacts] of borne.entries()) {
    const heights: readonly number[] = contacts.flatMap(({ corners }) => corners.map(({ y }) => y));
    const number: number = phases[index]!.source.phase;
    if (Math.max(...heights) - Math.min(...heights) > tolerance) general("contacts", number, Math.max(...heights) - Math.min(...heights), "what bears the mass lies on several levels");
  }
  const [first, last] = [group.phases[0], group.phases[group.phases.length - 1]];
  const wishes: ILevelWish[] = [];
  for (const wish of group.wishes) {
    if (!first || !last || wish.second < first.interval.start || wish.second > last.interval.end)
      errors.push(...refuseMass(MASS_MOVEMENT, "range", wish.second, "A second inside the phases", `Statement ${wish.statement} wants a place at a second outside the phases.`, "Ask for the phases that contain the second.").errors);
    const entered: ILevelWish | undefined = enterMassWish(wish, turn, set);
    if (entered) wishes.push(entered);
    else errors.push(...refuseMass(MASS_MOVEMENT, "unsupported", wish.statement, "A place in all three directions, or a weight along a world axis", `Statement ${wish.statement} leaves a direction free that is neither level nor upright.`, "State the place in all three directions.").errors);
  }
  if (errors.length) return { success: false, value: null, errors };

  function enterState({ centre, velocity, turning, acceleration }: AutoMovieKinematicsMassMovement.IState): AutoMovieKinematicsMassMovement.IState {
    return { centre: set.enter(centre), velocity: turn.enter(velocity), turning: turning && turn.enter(turning), acceleration: acceleration && turn.enter(acceleration) };
  }
  return { success: true, value: {
    turn, set, gravity: fall, start: enterState(group.start), end: group.end && enterState(group.end), wishes,
    phases: phases.map(({ source, joins }, index): ILevelPhase => ({
      source, joins, contacts: borne[index]!,
      impulse: turn.enter((source.pushes ?? []).reduce((sum, { impulse }) => V.add(sum, impulse), { x: 0, y: 0, z: 0 })),
      kept: 1 - joins.reduce((sum, { mass }) => sum + mass, 0) / source.mass,
    })),
    base: group.base ?? null, repeats: group.repeats ?? null,
  } };
}
