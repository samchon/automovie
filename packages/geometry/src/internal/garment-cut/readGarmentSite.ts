import type {
  IAutoMovieGarmentTopology,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { quaternionFromBasis } from "../rotation/rotationOperations/quaternionFromBasis";

/**
 * Read the frame of a site from the particles of the moving cloth, or `null`
 * while its face or mouth is folded to nothing.
 */
export function readGarmentSite(
  site: IAutoMovieGarmentTopology.ISite,
  at: (particle: number) => IAutoMovieVector3,
): IAutoMovieRigidTransform | null {
  if (site.type === "mouth") return mouth(site.particles.map(at));
  const [a, b, c] = site.particles.map(
    at,
  ) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  const u: IAutoMovieVector3 = V.subtract(b, a);
  const v: IAutoMovieVector3 = V.subtract(c, a);
  // The outer normal and the direction drawn on the flat face, where the cloth took them.
  const outer: IAutoMovieVector3 | null = unit(V.cross(u, v));
  const along: IAutoMovieVector3 | null = unit(
    V.add(V.scale(u, site.along[0]), V.scale(v, site.along[1])),
  );
  if (!outer || !along) return null;
  const position: IAutoMovieVector3 = V.add(
    a,
    V.add(V.scale(u, site.weights[1]), V.scale(v, site.weights[2])),
  );
  const out: IAutoMovieVector3 = site.side === "outer"
    ? outer
    : V.scale(outer, -1);
  // The cloth lies to the left of an edge or a mouth, so its right leads away.
  return site.normal === "y"
    ? frame(position, out, V.scale(along, -1))
    : frame(position, V.cross(along, outer), out);
}

/**
 * The rim has its cloth to the left seen from outside, so its vector area points
 * into the garment. Unlike a normal of one face it does not depend on the mesh.
 */
function mouth(
  points: readonly IAutoMovieVector3[],
): IAutoMovieRigidTransform | null {
  let length: number = 0;
  let sum: IAutoMovieVector3 = V.create(0, 0, 0);
  let area: IAutoMovieVector3 = V.create(0, 0, 0);
  const start: IAutoMovieVector3 = points[0]!;
  for (const [i, from] of points.entries()) {
    const to: IAutoMovieVector3 = points[(i + 1) % points.length]!;
    const chord: number = V.distance(from, to);
    length += chord;
    sum = V.add(sum, V.scale(V.add(from, to), chord / 2));
    area = V.add(area, V.cross(V.subtract(from, start), V.subtract(to, start)));
  }
  const out: IAutoMovieVector3 | null = unit(V.scale(area, -1));
  if (!out) return null;
  const centre: IAutoMovieVector3 = V.scale(sum, 1 / length);
  const toward: IAutoMovieVector3 = V.subtract(start, centre);
  const x: IAutoMovieVector3 | null = unit(
    V.subtract(toward, V.scale(out, V.dot(toward, out))),
  );
  return x && frame(centre, out, V.cross(x, out));
}

/** The frame with the given unit `y` and `z`, at right angles to each other. */
function frame(
  position: IAutoMovieVector3,
  y: IAutoMovieVector3,
  z: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  return { position, rotation: quaternionFromBasis(V.cross(y, z), y, z) };
}

function unit(vector: IAutoMovieVector3): IAutoMovieVector3 | null {
  const size: number = V.length(vector);
  return size > 0 ? V.scale(vector, 1 / size) : null;
}
