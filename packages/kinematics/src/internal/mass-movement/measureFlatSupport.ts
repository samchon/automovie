import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { ILoadRegion } from "./ILoadRegion";
import { leansWithin } from "./leansWithin";
import { outlineSharedLoad } from "./outlineSharedLoad";
import { readContactShare } from "./readContactShare";

/** Rounding of the parts of a unit vector that was turned. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Outline what contacts on one plane bear, where parallel forces alone decide it.
 *
 * It holds when all corners lie in one plane, all contacts push square to it, the
 * force leans within the friction of each, and nothing turns about its line. No contact
 * presses outside its corners, and parallel forces reach every place between them.
 * Moments about lines of the plane come from the pushes alone, so no other forces reach
 * farther, with limits on the pushes too. The outline is then moved along the force to
 * the asked height.
 *
 * @returns Nothing where one of these does not hold, and another method has to answer.
 */
export function measureFlatSupport(
  { contacts, force, twist, height, near }: IBearingQuestion,
): ILoadRegion | undefined {
  const normal: Vector | null | undefined = contacts[0]?.normal;
  const base: Vector | undefined = contacts[0]?.corners[0];
  if (!normal || !base || Math.abs(twist) > near * V.length(force))
    return undefined;
  for (const contact of contacts)
    if (
      !contact.normal || V.distance(contact.normal, normal) > ROUNDING || (contact.pull ??
        0) > 0 ||
      !leansWithin(contact, force) ||
      contact.corners.some((corner) => Math.abs(V.dot(normal, V.subtract(corner, base))) > near)
    ) return undefined;
  return outlineSharedLoad(
    contacts.map((contact) => ({
      ...readContactShare(contact, force),
      corners: contact.corners.map((corner) => {
        const rise: number = (height - corner.y) / force.y;
        return { x: corner.x + rise * force.x, z: corner.z + rise * force.z };
      }),
    })),
    near,
  );
}
