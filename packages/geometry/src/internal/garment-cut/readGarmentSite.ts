import type {
  IAutoMovieGarmentTopology,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { garmentProductScale } from "./garmentProductScale";
import { quaternionFromBasis } from "../rotation/rotationOperations/quaternionFromBasis";
import { resolveGarmentSite } from "./resolveGarmentSite";

/**
 * Read the frame of a site from the particles of the moving cloth, or `null`
 * while its face is folded to nothing, or its mouth has no length.
 *
 * @param fastened Ids of closures that are shut, moving any site that lists stops for them.
 */
export function readGarmentSite(
  site: IAutoMovieGarmentTopology.ISite,
  at: (particle: number) => IAutoMovieVector3,
  fastened?: readonly string[] | ReadonlySet<string>,
): IAutoMovieRigidTransform | null {
  const active: IAutoMovieGarmentTopology.ISite = resolveGarmentSite(
    site,
    fastened,
  );
  const points = active.particles.map(at);
  const beside = active.type === "mouth" && active.beside
    ? active.beside.map((corner) => corner === null ? null : at(corner))
    : [];
  // Areas and first moments are quadratic. At extreme scales, work in units
  // that keep those products normal, then return the centre in metres.
  let largest = 0;
  for (const list of [points, beside])
    for (const p of list)
      if (p) largest = Math.max(largest, Math.abs(p.x), Math.abs(p.y), Math.abs(p.z));
  const scale = garmentProductScale(largest);
  if (scale !== 1) {
    for (let i = 0; i < points.length; ++i) points[i] = V.scale(points[i]!, scale);
    for (let i = 0; i < beside.length; ++i)
      if (beside[i]) beside[i] = V.scale(beside[i]!, scale);
  }
  const result = active.type === "mouth" ? mouth(points, beside) : face(active, points);
  return result && scale !== 1 ? { ...result, position: V.scale(result.position, 1 / scale) } : result;
}

function face(
  active: IAutoMovieGarmentTopology.IFaceSite,
  points: readonly IAutoMovieVector3[],
): IAutoMovieRigidTransform | null {
  const a = points[0]!, b = points[1]!, c = points[2]!;
  const u: IAutoMovieVector3 = V.subtract(b, a);
  const v: IAutoMovieVector3 = V.subtract(c, a);
  // The outer normal and the direction drawn on the flat face, where the cloth took them.
  const outer: IAutoMovieVector3 | null = unit(V.cross(u, v));
  const along: IAutoMovieVector3 | null = unit(
    V.add(V.scale(u, active.along[0]), V.scale(v, active.along[1])),
  );
  if (!outer || !along) return null;
  const position: IAutoMovieVector3 = V.add(
    a,
    V.add(V.scale(u, active.weights[1]), V.scale(v, active.weights[2])),
  );
  const out: IAutoMovieVector3 = active.side === "outer"
    ? outer
    : V.scale(outer, -1);
  // The cloth lies to the left of an edge or a mouth, so its right leads away.
  return active.normal === "y"
    ? frame(position, out, V.scale(along, -1))
    : frame(position, V.cross(along, outer), out);
}

/**
 * The rim has its cloth to the left seen from outside, so its vector area points
 * into the garment. Unlike a normal of one face it does not depend on the mesh.
 *
 * A mouth that encloses less than the faces along its rim cover is shut. What it encloses then
 * follows from how its pieces lie on each other, so the frame leads away from those faces, across the rim.
 *
 * @param beside The third corner of the face along each piece of the rim, where one is known.
 */
function mouth(
  points: readonly IAutoMovieVector3[],
  beside: readonly (IAutoMovieVector3 | null)[],
): IAutoMovieRigidTransform | null {
  let length: number = 0;
  let sum: IAutoMovieVector3 = V.create(0, 0, 0);
  // Both areas are twice as large as drawn.
  let area: IAutoMovieVector3 = V.create(0, 0, 0);
  let covered: number = 0;
  let away: IAutoMovieVector3 = V.create(0, 0, 0);
  const start: IAutoMovieVector3 = points[0]!;
  for (const [i, from] of points.entries()) {
    const to: IAutoMovieVector3 = points[(i + 1) % points.length]!;
    const edge: IAutoMovieVector3 = V.subtract(to, from);
    const chord: number = V.length(edge);
    length += chord;
    sum = V.add(sum, V.scale(V.add(from, to), chord / 2));
    area = V.add(area, V.cross(V.subtract(from, start), V.subtract(to, start)));
    const corner: IAutoMovieVector3 | null = beside[i] ?? null;
    if (!corner || chord === 0) continue;
    const along: IAutoMovieVector3 = V.scale(edge, 1 / chord);
    const back: IAutoMovieVector3 = V.subtract(from, corner);
    const across: IAutoMovieVector3 = V.subtract(
      back,
      V.scale(along, V.dot(back, along)),
    );
    const height: number = V.length(across);
    covered += chord * height;
    if (height > 0) away = V.add(away, V.scale(V.scale(across, 1 / height), chord));
  }
  // Faces all round a hole lead nowhere together.
  const areaSize: number = V.length(area);
  const awaySize: number = areaSize < covered ? V.length(away) : 0;
  const out: IAutoMovieVector3 | null = awaySize > length / 2
    ? V.scale(away, 1 / awaySize)
    : areaSize > 0 ? V.scale(area, -1 / areaSize) : null;
  if (!out) return null;
  const centre: IAutoMovieVector3 = V.scale(sum, 1 / length);
  for (const point of points) {
    const toward: IAutoMovieVector3 = V.subtract(point, centre);
    const x: IAutoMovieVector3 | null = unit(
      V.subtract(toward, V.scale(out, V.dot(toward, out))),
    );
    if (x) return frame(centre, out, V.cross(x, out));
  }
  return null;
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
