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

/** Precision of a force that comes from a solved movement, as a part of its unit. */
const PRECISION: number = 1e-7;

/**
 * Tell the force of each contact of a piece at one second.
 *
 * The least forces are taken. At the border of what the contacts can give the search for
 * them may end without an answer by its rounding. Then those of the nearest wrench that the
 * contacts can give stand for them. The solve has shown that it is as near as its precision.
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
  const loads: IContactLoad[] = contacts.map(({ corners }) => ({ force: NONE, point: V.mean(corners), moment: NONE }));
  for (const { contact, corners } of limited) loads[contact] = gatherCornerLoad(contacts[contact]!, corners);
  const bearing: readonly number[] = contacts.flatMap((_, contact) =>
    ((!side || side.contacts.includes(contact)) && !limited.some((one) => one.contact === contact) ? [contact] : []));
  if (!cone || !bearing.length || (V.length(force) <= PRECISION * unit && V.length(moment) <= PRECISION * unit * length)) return loads;

  const placed: readonly ILevelContact[] = bearing.map((contact) => contacts[contact]!);
  const least: readonly IContactLoad[] | undefined = measureMassLoads(
    placed, readContactWrench({ mass: 0, gravity: NONE, acceleration: NONE, turning: moment, force: V.scale(force, -1), moment: NONE }), about, near,
  );
  if (least) {
    for (const [index, contact] of bearing.entries()) loads[contact] = least[index]!;
    return loads;
  }
  const wrench: readonly number[] = writeWrench(V.scale(force, 1 / unit), V.scale(moment, 1 / (unit * length)));
  const parts: readonly number[] = projectOnCone(cone.ways, wrench.map((one, row) => one - cone.rest[row]!))?.parts ?? cone.ways.map(() => 0);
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
  return loads;
}
