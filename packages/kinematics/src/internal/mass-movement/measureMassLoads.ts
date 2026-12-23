import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieResolvedContact, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IContactLoad } from "./IContactLoad";
import type { IContactWrench } from "./IContactWrench";
import { braceMassLoad } from "./braceMassLoad";
import { leansWithin } from "./leansWithin";
import { shareMassLoad } from "./shareMassLoad";

const ZERO: Vector = { x: 0, y: 0, z: 0 };

/** Part of the whole force below which a contact counts as unloaded, as the programs round. */
const LOADED: number = 1e-9;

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
  contacts: readonly IAutoMovieResolvedContact[],
  { force, moment, shift, twist }: IContactWrench,
  centre: Vector,
  near: number,
): readonly IContactLoad[] | undefined {
  const scale: number = Math.max(...contacts.flatMap(({ corners }) => corners.map((corner) => V.distance(corner, centre)))) || 1;
  const parts: readonly number[][] | undefined =
    force.y > 0 && Math.abs(twist) <= near * V.length(force) ? shareMassLoad(contacts, force, V.add(centre, shift), scale) : undefined;
  if (parts && contacts.every((contact, index) => leansWithin(contact, force) || sum(parts[index]!) <= LOADED))
    return contacts.map(({ corners }, index) => {
      const own: readonly number[] = parts[index]!;
      const whole: number = sum(own);
      return { force: V.scale(force, whole), point: whole > 0 ? average(corners, own, whole) : V.mean(corners), moment: ZERO };
    });
  return braceMassLoad(contacts, { force, moment }, centre, scale)?.map((forces, index) => {
    const { corners, normal } = contacts[index]!;
    const pressed: readonly number[] = forces.map((one) => (normal ? Math.max(0, V.dot(one, normal)) : V.length(one)));
    const whole: number = sum(pressed);
    const point: Vector = whole > 0 ? average(corners, pressed, whole) : V.mean(corners);
    return {
      force: forces.reduce((total, one) => V.add(total, one), ZERO), point,
      moment: forces.reduce((total, one, corner) => V.add(total, V.cross(V.subtract(corners[corner]!, point), one)), ZERO),
    };
  });
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function average(points: readonly Vector[], weights: readonly number[], whole: number): Vector {
  return points.reduce((total, point, index) => V.addScaled(total, point, weights[index]! / whole), ZERO);
}
