import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IContactLoad } from "./IContactLoad";
import type { IContactWrench } from "./IContactWrench";
import { braceMassLoad } from "./braceMassLoad";
import { gatherCornerLoad } from "./gatherCornerLoad";
import { leansWithin } from "./leansWithin";
import { shareMassLoad } from "./shareMassLoad";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Tell the force of each contact, in axes in which the whole force does not point
 * against y.
 *
 * Where parallel forces bear the bodies, they do. Only where they cannot do contacts
 * push against each other.
 *
 * @param near Distance below which two places are one, metres.
 * @param witness Whether to gather individual forces after checking equilibrium.
 * @param tolerance Metres to which contacts that push against each other keep the line of the whole force.
 * @returns Nothing for infeasible loads, `undecided` for an inconclusive search,
 *   or the loads in contact order. A feasibility check alone returns an empty list.
 */
export function measureMassLoads(
  contacts: readonly AutoMovieKinematicsMassSupport.IContact[],
  { force, moment, shift, twist }: IContactWrench,
  centre: IAutoMovieVector3,
  near: number,
  witness: boolean = true,
  tolerance: number = Infinity,
): readonly IContactLoad[] | "undecided" | undefined {
  const length: number = AutoMovieGeometryVector3.length(force);
  const torque: number = AutoMovieGeometryVector3.length(moment);
  // Even if their sum vanishes, reactions can be prescribed. The largest
  // required force component supplies a scale when the wrench supplies none.
  let required: number = 0;
  if (length === 0 && torque === 0) {
    for (const { normal, force: stated, most, passes } of contacts) {
      if (normal)
        required = Math.max(required, Math.abs(stated ?? 0), -(most ?? 0));
      if (passes) required = Math.max(required, passes.least, -passes.most);
    }
    if (required === 0)
      return witness
        ? contacts.map(({ corners }) => ({ force: ZERO, point: AutoMovieGeometryVector3.mean(corners), moment: ZERO }))
        : [];
  }
  let radius: number = 0;
  for (const { corners } of contacts)
    for (const corner of corners)
      radius = Math.max(radius, AutoMovieGeometryVector3.distance(corner, centre));
  const scale: number = radius || 1;
  const parts: readonly number[][] | undefined =
    force.y > 0 && Math.abs(twist) <= near * length
      ? shareMassLoad(contacts, force, AutoMovieGeometryVector3.add(centre, shift), scale)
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
    return !witness ? [] : contacts.map(({ corners }, index) => {
      const own: readonly number[] = parts[index]!;
      const whole: number = sum(own);
      return { force: AutoMovieGeometryVector3.scale(force, whole), point: whole > 0 ? average(corners, own, whole) : AutoMovieGeometryVector3.mean(corners), moment: ZERO };
    });
  const size: number = Math.max(length, torque / scale, required);
  const loads = braceMassLoad(contacts, { force, moment }, centre, scale, size, witness, tolerance);
  if (loads === undefined || loads === "undecided") return loads;
  return witness
    ? loads.map((forces, index) => gatherCornerLoad(contacts[index]!, forces))
    : [];
}

/** Part of the whole force below which a contact counts as unloaded, as the programs round. */
const LOADED: number = 1e-9;

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function average(
  points: readonly IAutoMovieVector3[],
  weights: readonly number[],
  whole: number,
): IAutoMovieVector3 {
  return points.reduce(
    (total, point, index) => AutoMovieGeometryVector3.addScaled(total, point, weights[index]! / whole),
    ZERO,
  );
}
