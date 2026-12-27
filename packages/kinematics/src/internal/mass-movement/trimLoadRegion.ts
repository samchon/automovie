import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { ILoadPlace } from "./ILoadPlace";
import type { ILoadRegion } from "./ILoadRegion";
import { boundLoadPlaces } from "./boundLoadPlaces";
import { isLimitedContact } from "./isLimitedContact";

/**
 * A vertical load with a nonzero turn, on one level with uniform friction.
 *
 * On an edge of length L, opposite transverse pushes of size |turn| / L
 * bear the turn. Their required normal forces trim a distance d from both
 * ends. Convex combinations of the remaining edge points also balance.
 *
 * Conversely, at a vertex take the linear form equal to one on both
 * incident edge unit vectors. Every arm from the vertex is a nonnegative
 * combination of them, so its length is bounded by this form. Summing the
 * corner torque bounds gives a value of at least d for the pressure point.
 * That is precisely the half-plane through the two trimmed endpoints.
 * Where an edge is too short the construction need not be sharp.
 */
export function trimLoadRegion(
  { contacts, force, twist, near }: IBearingQuestion,
  prepared?: ILoadRegion,
): ILoadRegion | undefined {
  const friction: number | null | undefined = contacts[0]?.friction;
  const height: number | undefined = contacts[0]?.corners[0]?.y;
  if (
    !friction || friction === Infinity ||
    contacts.some((contact: AutoMovieKinematicsMassSupport.IContact): boolean =>
      contact.normal?.y !== 1 || contact.normal.x !== 0 || contact.normal.z !== 0 ||
      contact.friction !== friction || (contact.pull ?? 0) !== 0 ||
      isLimitedContact(contact) || contact.corners.some((
        corner: IAutoMovieVector3,
      ): boolean => corner.y !== height),
    )
  ) return undefined;
  const { corners }: ILoadRegion = prepared ?? boundLoadPlaces(contacts.flatMap((
    { corners }: AutoMovieKinematicsMassSupport.IContact,
    owner: number,
  ): ILoadPlace[] =>
    corners.map(({ x, z }: IAutoMovieVector3): ILoadPlace => ({ x, z, bearers: [owner] })),
  ), near);
  if (corners.length < 2) return { bears: false, sides: [], corners: [] };
  const d: number = Math.abs(twist) / (friction * force.y);
  const places: ILoadPlace[] = [];
  for (const [index, a] of corners.entries()) {
    const b: ILoadPlace = corners[(index + 1) % corners.length]!;
    const dx: number = b.x - a.x;
    const dz: number = b.z - a.z;
    const length: number = AutoMovieGeometryMath.hypot(dx, dz);
    if (length < 2 * d)
      return corners.length === 2 ? { bears: false, sides: [], corners: [] } : undefined;
    const share: number = d / length;
    const bearers: readonly number[] = a.bearers[0] === b.bearers[0]
      ? a.bearers
      : [...a.bearers, ...b.bearers];
    places.push({ x: a.x + share * dx, z: a.z + share * dz, bearers });
    if (share < 0.5)
      places.push({ x: b.x - share * dx, z: b.z - share * dz, bearers });
    if (corners.length === 2) break;
  }
  return boundLoadPlaces(places, near);
}
