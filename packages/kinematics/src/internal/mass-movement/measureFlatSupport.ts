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
 * Outline what contacts on one plane — or multi-level parallel vertical frictionless
 * contacts — bear, where parallel forces alone decide it.
 *
 * On one plane, it holds when all corners lie in that plane, all contacts push square to
 * it, the force leans within the friction of each, and nothing turns about its line.
 *
 * Across multiple heights, when all contacts are strictly vertical, frictionless, have no
 * pull, no sliding, no axle pass limits, no conflicting caps, and the net force is purely
 * vertical with zero twist, every corner force is parallel to the vertical normal so corner
 * heights cancel identically out of horizontal moment equilibrium; `outlineSharedLoad` then
 * yields the exact 2D support polygon with zero LPs. Whenever friction, sliding, pull caps,
 * horizontal force lean, twist, or non-vertical normals are present across multiple levels,
 * returns `undefined` so the full 3D solver answers.
 *
 * @returns Nothing where one of these does not hold, and another method has to answer.
 */
export function measureFlatSupport(
  { contacts, force, twist, height, near }: IBearingQuestion,
): ILoadRegion | undefined {
  const normal: Vector | null | undefined = contacts[0]?.normal;
  const base: Vector | undefined = contacts[0]?.corners[0];
  const forceLen: number = V.length(force);
  if (!normal || !base || !(forceLen > 0) || Math.abs(twist) > near * forceLen)
    return undefined;
  let coplanar: boolean = true;
  let multiLevelFrictionlessVertical: boolean =
    normal.y >= 1 - ROUNDING &&
    force.y > 0 &&
    V.length(V.addScaled(force, normal, -V.dot(force, normal))) <=
      ROUNDING * forceLen;
  for (const contact of contacts) {
    if (!contact.normal) return undefined;
    // Frictionless contacts have no friction cone to absorb a tiny normal tilt (e.g. e = 2^-48),
    // so require exact normal equality when friction === 0 instead of rounding away the tilt.
    const normalMismatch: boolean =
      contact.friction === 0
        ? contact.normal.x !== normal.x ||
          contact.normal.y !== normal.y ||
          contact.normal.z !== normal.z
        : V.distance(contact.normal, normal) > ROUNDING;
    if (
      normalMismatch ||
      (contact.pull ?? 0) > 0 ||
      !leansWithin(contact, force)
    )
      return undefined;
    if (
      coplanar &&
      contact.corners.some(
        (corner) => Math.abs(V.dot(normal, V.subtract(corner, base))) > near,
      )
    )
      coplanar = false;
    if (multiLevelFrictionlessVertical) {
      const hasConflictingOrNegativeCap: boolean =
        (contact.share !== null &&
          (contact.force !== null ||
            contact.most !== null ||
            contact.share < 0)) ||
        (contact.force !== null &&
          (contact.most !== null || contact.force < 0)) ||
        (contact.most !== null && contact.most < 0);
      if (
        contact.friction !== 0 ||
        Boolean(contact.slides) ||
        Boolean(contact.passes) ||
        hasConflictingOrNegativeCap
      )
        multiLevelFrictionlessVertical = false;
    }
    if (!coplanar && !multiLevelFrictionlessVertical) return undefined;
  }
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
