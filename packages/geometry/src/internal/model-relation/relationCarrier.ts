import type { IAutoMovieVector3 } from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import type { IRelationCarrier } from "./IRelationCarrier";
import type { IRelationThing } from "./IRelationThing";

/**
 * Join the solids of a part into the one convex body that holds or carries
 * other things.
 *
 * Solids of different radii take the least, so the joined body never reaches
 * beyond the part's own convex hull.
 */
export function relationCarrier(thing: IRelationThing): IRelationCarrier {
  const [first] = thing.bodies;
  if (thing.bodies.some(({ joints }) => joints.at(-1) !== first!.joints.at(-1)))
    throw new RangeError(`The solids of ${thing.name} move against one another, so nothing lies in or on them as one`);
  const points: readonly IAutoMovieVector3[] = thing.bodies.flatMap(
    (body) => body.points,
  );
  return {
    body: first!,
    points,
    radius: Math.min(...thing.bodies.map((body) => body.radius)),
    faces: buildPhysicalHullFaces(points, false).faces,
  };
}
