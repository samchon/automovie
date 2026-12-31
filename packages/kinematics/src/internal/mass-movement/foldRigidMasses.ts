import {
  AutoMovieGeometryPhysicalMassPropertiesOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieMotionInterval,
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedPieces,
  IAutoMovieRigMass,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import { AutoMoviePhysicsLinkInertia } from "@automovie/physics";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { readLinkFrame } from "./readLinkFrame";

/**
 * Gather the masses of links that stay fixed to each other throughout an interval.
 *
 * Such links weigh as one stiff thing in the frame of the one nearest to the root, so nothing behind it has to be placed.
 * Its joints keep one value at every second of the interval. A joint that merely stands still at one second does not.
 *
 * A link that comes off keeps its own mass, since it leaves the others. The masses must not change during the interval,
 * so a body with a vessel is not for this.
 *
 * @param own The pieces of the body.
 * @param centresOnly Whether nobody asks for the moments of inertia. Those of the answer then count nothing.
 * @returns A mass for each link. One whose mass went to another link has 0 kilograms.
 */
export function foldRigidMasses(
  { rig, fixed }: IAutoMovieResolvedBody,
  body: number,
  own: readonly IAutoMovieResolvedPieces[],
  interval: IAutoMovieMotionInterval,
  masses: readonly IAutoMovieRigMass[],
  centresOnly: boolean,
): readonly IAutoMovieRigMass[] {
  // Values are read inside the interval, from the right at its start and from the left at its end. Curves that only
  // touch it from outside are therefore never read, unless the interval is one second.
  const spans: boolean = interval.start < interval.end;
  const active: readonly IAutoMovieResolvedPieces[] = own.filter((one) => spans
    ? one.interval.start < interval.end && one.interval.end > interval.start
    : one.interval.start <= interval.end && one.interval.end >= interval.start);
  // Without curves a fixed body stays where it begins, which other readers place.
  if (fixed || active.length === 0) return masses;
  const parted: ReadonlySet<number> = new Set(own.flatMap((one) => (one.parted ?? []).map(({ link }) => link)));
  const held: Map<number, number> = new Map();
  const into: Int32Array = Int32Array.from(rig.links, (_, link) => link);
  let folds: boolean = false;
  // A parent stands before its children.
  for (let link: number = 1; link < rig.links.length; ++link) {
    const { parent, first, count } = rig.links[link]!;
    if (parted.has(link)) continue;
    let rests: boolean = true;
    for (let at: number = first; rests && at < first + count; ++at) {
      const value: number | null = heldValue(active, at, interval);
      if (value === null) rests = false;
      else held.set(at, value);
    }
    if (!rests) continue;
    into[link] = into[parent]!;
    folds ||= masses[link]!.mass > 0;
  }
  if (!folds) return masses;

  // Only the joints between folded links count, so the others may have any value.
  const values: Float64Array = Float64Array.from(rig.coordinates, ({ rest }, at) => held.get(at) ?? rest);
  const folded: readonly number[] = masses.flatMap(({ mass }, link) => mass > 0 && into[link] !== link ? [link] : []);
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig,
    // The frames count only against each other, so the root lies at the origin.
    pose: { body, root: readLinkFrame(values, -1), values, velocity: null, rates: null },
    want: { links: Int32Array.from(folded) },
  });
  if (!swept.success) return masses;
  const { frames } = swept.value;
  const groups: Map<number, IAutoMovieCombinePhysicalMassProperties.IPart[]> = new Map();
  for (const link of folded) {
    const lead: number = into[link]!;
    let group = groups.get(lead);
    if (group === undefined) {
      groups.set(lead, group = []);
      if (masses[lead]!.mass > 0) group.push(partOf(masses[lead]!, centresOnly, (frame) => frame));
    }
    const relative: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareRelative(
      readLinkFrame(frames, lead),
    )(readLinkFrame(frames, link));
    group.push(partOf(masses[link]!, centresOnly, AutoMovieGeometryRigidTransform.prepareCompose(relative)));
  }
  const gathered: IAutoMovieRigMass[] = masses.slice();
  for (const link of folded) gathered[link] = AutoMoviePhysicsLinkInertia.combine({ parts: [] });
  for (const [lead, parts] of groups) gathered[lead] = AutoMoviePhysicsLinkInertia.combine({ parts });
  return gathered;
}

/** The one value that a coordinate has at every second of an interval, or `null` where it changes. */
function heldValue(
  active: readonly IAutoMovieResolvedPieces[],
  coordinate: number,
  { start, end }: IAutoMovieMotionInterval,
): number | null {
  // Whether a second lies at or past a bound that the interval does not read across.
  const past = (second: number, bound: number): boolean => start < end ? second >= bound : second > bound;
  let held: number | null = null;
  for (const one of active) {
    const curve: IAutoMovieStagedCurve | null = one.coordinates[coordinate]!;
    if (curve === null) {
      const value: number = one.still[coordinate]!;
      if (held !== null && value !== held) return null;
      held = value;
      continue;
    }
    const { times, coefficients, terminal, repeats } = curve;
    if (repeats) return null;
    const last: number = times.length - 2;
    for (let piece: number = 0; piece <= last; ++piece) {
      // Outside its times a curve keeps the value of the nearest end.
      if ((piece < last && past(start, times[piece + 1]!)) || (piece > 0 && past(times[piece]!, end))) continue;
      const at: number = 4 * piece;
      const value: number = coefficients[at]!;
      if (coefficients[at + 1] !== 0 || coefficients[at + 2] !== 0 || coefficients[at + 3] !== 0) return null;
      if (held !== null && value !== held) return null;
      held = value;
    }
    if (terminal && !past(times[last + 1]!, end) && terminal[0] !== held) return null;
  }
  return held;
}

/** A mass with its principal moments, in the frame to which its own is taken. */
function partOf(
  one: IAutoMovieRigMass,
  centresOnly: boolean,
  take: (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform,
): IAutoMovieCombinePhysicalMassProperties.IPart {
  const { mass, centre }: IAutoMovieRigMass = one;
  const turned: IAutoMoviePrincipalTensorFrame | null = centresOnly ? null : principalOf(one);
  const { position, rotation }: IAutoMovieRigidTransform = take({
    position: centre,
    rotation: turned?.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
  });
  return {
    mass,
    centerOfMass: position,
    inertia: turned?.moments ?? { x: 0, y: 0, z: 0 },
    inertiaRotation: rotation,
  };
}

/** The principal axes of a mass, or `null` for a point. */
function principalOf({ moments: { x, y, z }, products }: IAutoMovieRigMass): IAutoMoviePrincipalTensorFrame | null {
  return x + y + z > 0
    ? AutoMovieGeometryPhysicalMassPropertiesOperations.physicalPrincipalAxes([
        [x, products.z, products.y],
        [products.z, y, products.x],
        [products.y, products.x, z],
      ])
    : null;
}
