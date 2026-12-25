import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IContactLoad } from "./IContactLoad";
import type { IContactWrench } from "./IContactWrench";
import { braceMassLoad } from "./braceMassLoad";
import { gatherCornerLoad } from "./gatherCornerLoad";
import { leansWithin } from "./leansWithin";
import { shareMassLoad } from "./shareMassLoad";

const ZERO: Vector = { x: 0, y: 0, z: 0 };

/**
 * Tell the force of each contact, in axes in which the whole force does not point
 * against y.
 *
 * Where parallel forces bear the bodies, they do. Only where they cannot do contacts
 * push against each other.
 *
 * @param near Distance below which two places are one, metres.
 * @returns Nothing where the contacts cannot give the force and the moment.
 */
export function measureMassLoads(
  contacts: readonly AutoMovieKinematicsMassSupport.IContact[],
  { force, moment, shift, twist }: IContactWrench,
  centre: Vector,
  near: number,
): readonly IContactLoad[] | undefined {
  const scale: number = Math.max(...contacts.flatMap(({ corners }) => corners.map((
    corner,
  ) => V.distance(corner, centre)))) ||
    1;
  const parts: readonly number[][] | undefined =
    force.y > 0 && Math.abs(twist) <= near * V.length(force)
      ? shareMassLoad(contacts, force, V.add(centre, shift), scale)
      : undefined;
  // An axle that has to pass on a force does so on an unloaded contact too.
  const idle = (
    { passes }: AutoMovieKinematicsMassSupport.IContact,
    own: readonly number[],
  ): boolean =>
    sum(own) <= LOADED && (!passes || (passes.least <= 0 && passes.most >= 0));
  if (
    parts &&
    contacts.every((contact, index) => leansWithin(contact, force) || idle(contact, parts[index]!))
  )
    return contacts.map(({ corners }, index) => {
      const own: readonly number[] = parts[index]!;
      const whole: number = sum(own);
      return { force: V.scale(force, whole), point: whole > 0 ? average(corners, own, whole) : V.mean(corners), moment: ZERO };
    });
  return braceMassLoad(contacts, { force, moment }, centre, scale)?.map(
    (forces, index) => gatherCornerLoad(contacts[index]!, forces),
  );
}

/** Part of the whole force below which a contact counts as unloaded, as the programs round. */
const LOADED: number = 1e-9;

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function average(
  points: readonly Vector[],
  weights: readonly number[],
  whole: number,
): Vector {
  return points.reduce(
    (total, point, index) => V.addScaled(total, point, weights[index]! / whole),
    ZERO,
  );
}
