import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IGroupHold } from "./IGroupHold";
import type { ILevelGroup } from "./ILevelGroup";
import { MASS_MOVEMENT } from "./MASS_MOVEMENT";
import { moveCommonMass } from "./moveCommonMass";
import { moveHeldMasses } from "./moveHeldMasses";
import { readMassGroup } from "./readMassGroup";
import { refuseMass } from "./refuseMass";

/** Rounding of a second that comes from a few sums. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Move groups of bodies.
 *
 * Groups that hold each other are moved together. Without a hold each moves by itself, and
 * where the place of its load on one level plane tells everything, that smaller form is
 * asked first. What it cannot decide, such as a path that would leave the friction, goes on
 * to the form with whole forces and moments.
 */
export function moveCommonMasses(
  { gravity, groups: asked, holds, tolerance }: AutoMovieKinematicsMassMovement.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IAnswer> {
  for (const { relation, a, b, interval } of holds)
    if (!asked[a] || !asked[b] || a === b || interval.end <= interval.start)
      return refuseMass(MASS_MOVEMENT, "range", relation, "A hold with a length between two different groups of the call", `Relation ${relation} holds group ${a} and group ${b} from ${interval.start} to ${interval.end} s, and the call has ${asked.length} groups.`, "Name two groups of the call and an interval with a length.");

  const read: ILevelGroup[] = [];
  for (const [index, group] of asked.entries()) {
    const own: IAutoMovieStagingResult<ILevelGroup> = readMassGroup(group, gravity, tolerance, holds.flatMap((hold, number): readonly IGroupHold[] =>
      hold.a === index || hold.b === index ? [{ number, side: hold.a === index ? 1 : -1, hold }] : []));
    if (!own.success) return own;
    read.push(own.value);
  }
  for (const { relation, a, b, interval: { start, end } } of holds) {
    const [begins, ends]: readonly (readonly number[])[] = [
      [a, b].map((group) => Math.max(start, read[group]!.phases[0]!.source.interval.start)),
      [a, b].map((group) => { const { phases } = read[group]!; return Math.min(end, phases[phases.length - 1]!.source.interval.end); }),
    ];
    const near: number = ROUNDING * Math.max(1, ...[...begins!, ...ends!].map(Math.abs));
    if (Math.abs(begins![0]! - begins![1]!) > near || Math.abs(ends![0]! - ends![1]!) > near)
      return refuseMass(MASS_MOVEMENT, "range", relation, "A hold that acts on both groups at every second of it", `Relation ${relation} holds group ${a} and group ${b} from ${start} to ${end} s, and in a part of that time only one of them has a phase.`, "Give both groups phases over the whole hold, or shorten the hold.");
  }
  if (holds.length) {
    const moved: IAutoMovieStagingResult<readonly AutoMovieKinematicsMassMovement.IMovement[]> = moveHeldMasses(read, asked.map(({ bodies }) => bodies), tolerance);
    return moved.success ? { success: true, value: { groups: moved.value } } : moved;
  }

  const groups: AutoMovieKinematicsMassMovement.IMovement[] = [];
  for (const [index, group] of read.entries()) {
    const { bodies } = asked[index]!;
    const pressed: IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IMovement> | null = group.pressed ? moveCommonMass(group, bodies, tolerance) : null;
    if (pressed?.success) {
      groups.push(pressed.value);
      continue;
    }
    if (pressed && pressed.errors.some(({ kind }) => kind !== "unsupported")) return pressed;
    const moved: IAutoMovieStagingResult<readonly AutoMovieKinematicsMassMovement.IMovement[]> = moveHeldMasses([group], [bodies], tolerance);
    if (!moved.success) return moved;
    groups.push(...moved.value);
  }
  return { success: true, value: { groups } };
}
