import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";

import type { HeldCones } from "./HeldCones";
import type { IHeldControl } from "./IHeldControl";
import type { IHeldForces } from "./IHeldForces";
import type { IHeldModel } from "./IHeldModel";
import type { IHeldPiece } from "./IHeldPiece";
import type { ILevelContact } from "./ILevelContact";
import type { IWrenchCone } from "./IWrenchCone";
import { boundControls } from "./boundControls";
import { findWrenchPlane } from "./findWrenchPlane";
import { missContactForce } from "./missContactForce";
import { readHeldForces } from "./readHeldForces";
import { readHeldSum } from "./readHeldSum";
import { stateHeldControls } from "./stateHeldControls";
import { writeWrench } from "./writeWrench";

/** Parts of a piece at which it is read while its contacts move against each other. */
const READ: readonly number[] = [1 / 4, 1 / 2, 3 / 4];

/**
 * Measure how far an answer misses what the contacts can give between its control numbers.
 *
 * Only three kinds of pieces can miss it. Where contacts move against each other, what they
 * can give changes between the control numbers, and it is read at single seconds. Where
 * nothing gives a moment about a point or a line, that moment is asked at the ends alone.
 * While the contacts rest it is one polynomial along one direction, so its control numbers
 * bound it at every second. Where a stated load, the slip of a contact or what an axle passes on
 * changes, its rows are products of curves, and the forces are read against it at single seconds.
 * All others are proven by their control numbers.
 *
 * @returns At least the greatest miss over the pieces whose contacts rest, and the greatest
 *   that was read in the others, metres. Infinity where it could not be told.
 */
export function measureHeldError(
  model: IHeldModel,
  cones: HeldCones,
  values: readonly number[],
): number {
  const { groups, size: { length } } = model;
  const controls: readonly IHeldControl[] = stateHeldControls(
    model,
    cones,
    values,
    false,
  );
  let most: number = 0;
  for (const [number, { pieces, force: unit }] of groups.entries()) for (
    const [index, piece] of
    pieces.entries()
  ) {
    if (!piece.bears) continue;
    const h: number = piece.end - piece.begin;
    const read: (at: number) => IHeldForces = readHeldForces(
      model,
      number,
      index,
      values,
    );
    if (
      groups[number]!.limited.some((one) => one.piece === index && follows(groups[number]!.level.phases[piece.phase]!.contacts[one.contact]!))
    )
      for (const part of READ)
        most =
        Math.max(most, (missForces(piece, read(part * h)) * length) / unit);
    if (!piece.moving) {
      const { ends, rest }: IWrenchCone = cones(number, index, null, 0, false);
      if (!ends.length) continue;
      const wrenches: readonly (readonly number[])[] = controls.filter((one) => one.group === number && one.piece === index).map(
        ({ parts }) => parts.map((part) => readHeldSum(part, values)),
      );
      for (const direction of ends)
        most =
          Math.max(most, length * boundControls(wrenches.map((wrench) => direction.reduce((
          sum,
          one,
          row,
        ) => sum + one * (wrench[row]! - rest[row]!), 0))));
      continue;
    }
    for (const part of READ) {
      const cone: IWrenchCone = cones(number, index, null, part * h, false);
      const { open: { force, moment } }: IHeldForces = read(part * h);
      const wrench: readonly number[] = writeWrench(
        V.scale(force, 1 / unit),
        V.scale(moment, 1 / (unit * length)),
      );
      const missed: readonly number[] = cone.ends.map((direction) =>
        Math.abs(
          direction.reduce(
            (sum, one, row) => sum + one * (wrench[row]! - cone.rest[row]!),
            0,
          ),
        ),
      );
      most =
        Math.max(most, ...missed.map((one) => one * length), (findWrenchPlane(cone, wrench)?.away ?? Infinity) * length);
    }
  }
  return most;
}

/** Whether what is known of the force of a contact is a curve. */
function follows({ load, slid, passed }: ILevelContact): boolean {
  return load !== null || slid.length > 0 || passed !== null;
}

/** The greatest distance of such a contact from what is known of its force, newtons. */
function missForces(
  { sides }: IHeldPiece,
  { contacts, limited, force }: IHeldForces,
): number {
  return Math.max(0, ...limited.filter(({ contact }) => follows(contacts[contact]!)).map((
    { contact, corners },
  ) =>
    // Beside a change of the contacts nothing is stated, and a load grows there from nothing.
    missContactForce(contacts[contact]!, corners, force, sides.every((side) => side.inside || (!side.joined && side.contacts.includes(contact))))));
}
