import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { ILoadRegion } from "./ILoadRegion";
import { leansWithin } from "./leansWithin";
import { outlinePointPair } from "./outlinePointPair";
import { outlineSharedLoad } from "./outlineSharedLoad";
import { readContactShare } from "./readContactShare";
import { trimLoadRegion } from "./trimLoadRegion";

/** Rounding of the parts of a unit vector that was turned. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Outline what contacts on one plane — or multi-level parallel vertical frictionless
 * contacts — bear, where parallel forces alone decide it.
 *
 * On one plane, it holds when all corners lie in that plane, all contacts push square to
 * it, the force leans within the friction of each, and nothing turns about its line.
 * A vertical load with a turn can also have an exact outline on a uniform surface.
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
  question: IBearingQuestion,
  prepared?: ILoadRegion,
): ILoadRegion | undefined {
  const { contacts, force, twist, height, near }: IBearingQuestion = question;
  if (twist !== 0 && force.x === 0 && force.z === 0 && force.y > 0)
    return trimLoadRegion(question, prepared);
  const normal: IAutoMovieVector3 | null | undefined = contacts[0]?.normal;
  const base: IAutoMovieVector3 | undefined = contacts[0]?.corners[0];
  const forceLen: number = AutoMovieGeometryVector3.length(force);
  if (!normal || !base || forceLen === 0 || Math.abs(twist) > near * forceLen)
    return undefined;
  if (contacts.length === 2 && (force.x !== 0 || force.z !== 0)) {
    const segment = outlinePointPair(question);
    if (segment !== undefined) return segment;
  }
  let coplanar: boolean = true;
  let multiLevelFrictionlessVertical: boolean =
    normal.x === 0 &&
    normal.z === 0 &&
    normal.y >= 1 - ROUNDING &&
    force.x === 0 &&
    force.z === 0 &&
    force.y > 0;
  const shared: {
    readonly corners: readonly { readonly x: number; readonly z: number }[];
    readonly least: number;
    readonly most: number;
  }[] = [];
  for (const contact of contacts) {
    if (!contact.normal) return undefined;
    // Frictionless contacts have no friction cone to absorb a tiny normal tilt (e.g. e = 2^-48),
    // so require exact normal equality when friction === 0 instead of rounding away the tilt.
    const normalMismatch: boolean =
      contact.friction === 0
        ? contact.normal.x !== normal.x ||
          contact.normal.y !== normal.y ||
          contact.normal.z !== normal.z
        : AutoMovieGeometryVector3.distance(contact.normal, normal) > ROUNDING;
    if (
      normalMismatch ||
      (contact.pull ?? 0) > 0 ||
      !leansWithin(contact, force)
    )
      return undefined;
    const bounds = readContactShare(contact, force);
    if (bounds === null) return undefined;
    if (
      coplanar &&
      contact.corners.some(
        (corner) => Math.abs(AutoMovieGeometryVector3.dot(normal, AutoMovieGeometryVector3.subtract(corner, base))) > near,
      )
    )
      coplanar = false;
    if (
      multiLevelFrictionlessVertical &&
      (contact.friction !== 0 ||
        Boolean(contact.slides) ||
        Boolean(contact.passes))
    )
      multiLevelFrictionlessVertical = false;
    if (!coplanar && !multiLevelFrictionlessVertical) return undefined;
    shared.push({
      ...bounds,
      corners: contact.corners.map((corner) => {
        const rise: number = (height - corner.y) / force.y;
        return { x: corner.x + rise * force.x, z: corner.z + rise * force.z };
      }),
    });
  }
  return outlineSharedLoad(shared, near);
}
