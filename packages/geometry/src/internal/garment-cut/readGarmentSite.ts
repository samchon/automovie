import type {
  IAutoMovieGarmentTopology,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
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
    for (let i = 0; i < points.length; ++i) points[i] = AutoMovieGeometryVector3.scale(points[i]!, scale);
    for (let i = 0; i < beside.length; ++i)
      if (beside[i]) beside[i] = AutoMovieGeometryVector3.scale(beside[i]!, scale);
  }
  const result = active.type === "mouth" ? mouth(points, beside) : face(active, points);
  return result && scale !== 1 ? { ...result, position: AutoMovieGeometryVector3.scale(result.position, 1 / scale) } : result;
}

function face(
  active: IAutoMovieGarmentTopology.IFaceSite,
  points: readonly IAutoMovieVector3[],
): IAutoMovieRigidTransform | null {
  const a = points[0]!, b = points[1]!, c = points[2]!;
  const u: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(b, a);
  const v: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(c, a);
  // The outer normal and the direction drawn on the flat face, where the cloth took them.
  const outer: IAutoMovieVector3 | null = unit(AutoMovieGeometryVector3.cross(u, v));
  const along: IAutoMovieVector3 | null = unit(
    AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(u, active.along[0]), AutoMovieGeometryVector3.scale(v, active.along[1])),
  );
  if (!outer || !along) return null;
  const position: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    a,
    AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.scale(u, active.weights[1]), AutoMovieGeometryVector3.scale(v, active.weights[2])),
  );
  const out: IAutoMovieVector3 = active.side === "outer"
    ? outer
    : AutoMovieGeometryVector3.scale(outer, -1);
  // The cloth lies to the left of an edge or a mouth, so its right leads away.
  return active.normal === "y"
    ? frame(position, out, AutoMovieGeometryVector3.scale(along, -1))
    : frame(position, AutoMovieGeometryVector3.cross(along, outer), out);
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
  let sum: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0, 0, 0);
  // Both areas are twice as large as drawn.
  let area: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0, 0, 0);
  let covered: number = 0;
  let away: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0, 0, 0);
  const start: IAutoMovieVector3 = points[0]!;
  for (const [i, from] of points.entries()) {
    const to: IAutoMovieVector3 = points[(i + 1) % points.length]!;
    const edge: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(to, from);
    const chord: number = AutoMovieGeometryVector3.length(edge);
    length += chord;
    sum = AutoMovieGeometryVector3.add(sum, AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(from, to), chord / 2));
    area = AutoMovieGeometryVector3.add(area, AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(from, start), AutoMovieGeometryVector3.subtract(to, start)));
    const corner: IAutoMovieVector3 | null = beside[i] ?? null;
    if (!corner || chord === 0) continue;
    const along: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(edge, 1 / chord);
    const back: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(from, corner);
    const across: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      back,
      AutoMovieGeometryVector3.scale(along, AutoMovieGeometryVector3.dot(back, along)),
    );
    const height: number = AutoMovieGeometryVector3.length(across);
    covered += chord * height;
    if (height > 0) away = AutoMovieGeometryVector3.add(away, AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.scale(across, 1 / height), chord));
  }
  // Faces all round a hole lead nowhere together.
  const areaSize: number = AutoMovieGeometryVector3.length(area);
  const awaySize: number = areaSize < covered ? AutoMovieGeometryVector3.length(away) : 0;
  const out: IAutoMovieVector3 | null = awaySize > length / 2
    ? AutoMovieGeometryVector3.scale(away, 1 / awaySize)
    : areaSize > 0 ? AutoMovieGeometryVector3.scale(area, -1 / areaSize) : null;
  if (!out) return null;
  const centre: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(sum, 1 / length);
  for (const point of points) {
    const toward: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(point, centre);
    const x: IAutoMovieVector3 | null = unit(
      AutoMovieGeometryVector3.subtract(toward, AutoMovieGeometryVector3.scale(out, AutoMovieGeometryVector3.dot(toward, out))),
    );
    if (x) return frame(centre, out, AutoMovieGeometryVector3.cross(x, out));
  }
  return null;
}

/** The frame with the given unit `y` and `z`, at right angles to each other. */
function frame(
  position: IAutoMovieVector3,
  y: IAutoMovieVector3,
  z: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  return { position, rotation: quaternionFromBasis(AutoMovieGeometryVector3.cross(y, z), y, z) };
}

function unit(vector: IAutoMovieVector3): IAutoMovieVector3 | null {
  const size: number = AutoMovieGeometryVector3.length(vector);
  return size > 0 ? AutoMovieGeometryVector3.scale(vector, 1 / size) : null;
}
