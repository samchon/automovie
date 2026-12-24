import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IContactLoad } from "./IContactLoad";
import type { IHeldForces } from "./IHeldForces";
import type { IHeldPiece } from "./IHeldPiece";
import type { ILevelContact } from "./ILevelContact";
import type { IWrenchCone } from "./IWrenchCone";
import { gatherCornerLoad } from "./gatherCornerLoad";
import { listContactPushes } from "./listContactPushes";
import { measureMassLoads } from "./measureMassLoads";
import { projectOnCone } from "./projectOnCone";
import { readContactWrench } from "./readContactWrench";
import { writeWrench } from "./writeWrench";

const NONE: Vector = { x: 0, y: 0, z: 0 };

/**
 * Tell the force of each contact of a piece at one second.
 *
 * The least forces are taken. At the border of what the contacts can give the search for
 * them may end without an answer by its rounding. Then those of the nearest wrench that the
 * contacts can give stand for them.
 *
 * A solve stays within what the contacts can give by its tolerance, and a movement that they
 * cannot bear is drawn all the same. What they do not give is laid on all of them alike, as a
 * force and a moment beside their own, so that the loads always sum to the balance.
 *
 * @param side The end of the piece at that second, or `null` between its ends.
 * @param cone What the contacts can give there.
 * @param unit Unit of force, newtons.
 * @param length Unit of length, metres.
 * @param near Distance below which two places are one, metres.
 * @returns One for each contact of the phase in their order. One that does not bear has none.
 */
export function shareHeldLoad(
  { about, contacts, limited, open: { force, moment } }: IHeldForces,
  side: IHeldPiece.ISide | null,
  cone: IWrenchCone | null,
  unit: number,
  length: number,
  near: number,
): readonly IContactLoad[] {
  const loads: IContactLoad[] = contacts.map(({ corners }) => ({
    force: NONE,
    point: V.mean(corners),
    moment: NONE,
  }));
  for (const { contact, corners } of limited)
    loads[contact] =
    gatherCornerLoad(contacts[contact]!, corners);
  const bearing: readonly number[] = contacts.flatMap((_, contact) =>
    ((!side || side.contacts.includes(contact)) && !limited.some((one) => one.contact === contact) ? [contact] : []));
  if (
    !cone ||
    (V.length(force) <= PRECISION * unit &&
    V.length(moment) <= PRECISION * unit * length)
  )
    return loads;

  const placed: readonly ILevelContact[] = bearing.map(
    (contact) => contacts[contact]!,
  );
  // Where every contact has a known force, nothing is left to share, and what is missing is laid on them below.
  const least: readonly IContactLoad[] | undefined = placed.length
    ? measureMassLoads(
        placed,
        readContactWrench({
          mass: 0,
          gravity: NONE,
          acceleration: NONE,
          turning: moment,
          force: V.scale(force, -1),
          moment: NONE,
        }),
        about,
        near,
      )
    : [];
  if (least)
    for (const [index, contact] of bearing.entries())
    loads[contact] =
    least[index]!;
  if (!least) {
    const wrench: readonly number[] = writeWrench(
      V.scale(force, 1 / unit),
      V.scale(moment, 1 / (unit * length)),
    );
    const parts: readonly number[] = projectOnCone(cone.ways, wrench.map((
      one,
      row,
    ) => one - cone.rest[row]!))?.parts ??
      cone.ways.map(() => 0);
    let way: number = 0;
    for (const [index, contact] of placed.entries()) {
      const { normal, pull, corners }: ILevelContact = contact;
      const pushes: number = listContactPushes(contact).length;
      loads[bearing[index]!] = gatherCornerLoad(contact, corners.map(() => {
        let sum: Vector = normal && pull && pull < Infinity ? V.scale(normal, -pull) : NONE;
        for (let push: number = 0; push < pushes; ++push, ++way) {
          const [x, y, z]: readonly number[] = cone.ways[way]!;
          sum = V.addScaled(sum, { x: x!, y: y!, z: z! }, parts[way]! * unit);
        }
        return sum;
      }));
    }
  }

  let [push, turn]: [Vector, Vector] = [force, moment];
  for (
    const { force: own, point, moment: turned } of
    bearing.map((contact) => loads[contact]!)
  ) {
    push = V.subtract(push, own);
    turn =
      V.subtract(turn, V.add(V.cross(V.subtract(point, about), own), turned));
  }
  // What nothing gives about the upright line is told as untested and laid on nobody.
  if (cone.loose) turn = { ...turn, y: 0 };
  if (
    V.length(push) <= PRECISION * unit &&
    V.length(turn) <= PRECISION * unit * length
  )
    return loads;
  const taking: readonly number[] = bearing.length
    ? bearing
    : side
      ? side.contacts
      : contacts.map((_, contact) => contact);
  const part: Vector = V.scale(push, 1 / taking.length);
  for (const contact of taking)
    turn =
    V.subtract(turn, V.cross(V.subtract(loads[contact]!.point, about), part));
  for (const contact of taking) {
    const { force: own, point, moment: turned }: IContactLoad = loads[contact]!;
    loads[contact] =
      { force: V.add(own, part), point, moment: V.addScaled(turned, turn, 1 / taking.length) };
  }
  return loads;
}

/** Precision of a force that comes from a solved movement, as a part of its unit. */
const PRECISION: number = 1e-7;
