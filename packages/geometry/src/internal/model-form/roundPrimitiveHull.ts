import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { installPhysicalHullTables } from "../convex-hull/physical-hull/installPhysicalHullTables";
import { weldDistance } from "../mesh-topology/weldDistance";
import { circleDirections } from "../primitive-meshing/circleDirections";

/**
 * Closed-form convex hull of an upright Y-axis cylinder or cone matching
 * `tessellate`'s circular ring directions (`cone` base at `+height / 2` and
 * apex at `-height / 2`).
 */
export function roundPrimitiveHull(
  kind: "cylinder" | "cone",
  radius: number,
  height: number,
  sides: number,
): IAutoMoviePhysicalHullFaces.IHull {
  const halfH: number = height / 2;
  if (
    radius <= 0 || halfH <= 0
  )
    throw new RangeError(
      "Round primitive hull requires positive representable dimensions",
    );
  const directions: (readonly [number, number])[] = circleDirections(sides);
  const top: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(sides);
  for (let s: number = 0; s < sides; ++s) {
    const pair: readonly [number, number] = directions[s]!;
    top[s] = { x: pair[0] * radius, y: halfH, z: pair[1] * radius };
  }
  const topLoop: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(sides);
  for (let s: number = 0; s < sides; ++s) topLoop[s] = top[sides - 1 - s]!;
  const tolerance: number = weldDistance(Math.max(radius, halfH));

  if (kind === "cylinder") {
    const bot: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(sides);
    const vertices: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
      2 * sides,
    );
    let hullRadius: number = 0;
    for (let s: number = 0; s < sides; ++s) {
      const t: IAutoMovieVector3 = top[s]!;
      const b: IAutoMovieVector3 = { x: t.x, y: -halfH, z: t.z };
      bot[s] = b;
      vertices[s] = t;
      vertices[sides + s] = b;
      const dist: number = hypotBinary64(t.x, halfH, t.z);
      if (dist > hullRadius) hullRadius = dist;
    }
    const faces: IAutoMoviePhysicalHullFaces.IFace[] =
      new Array<IAutoMoviePhysicalHullFaces.IFace>(sides + 2);
    faces[0] = {
      normal: { x: 0, y: 1, z: 0 },
      offset: halfH,
      loop: topLoop,
    };
    faces[1] = {
      normal: { x: 0, y: -1, z: 0 },
      offset: halfH,
      loop: bot.slice(),
    };
    let depth: number = halfH;
    for (let s: number = 0; s < sides; ++s) {
      const next: number = s + 1 < sides ? s + 1 : 0;
      const t0: IAutoMovieVector3 = top[s]!;
      const t1: IAutoMovieVector3 = top[next]!;
      const ex: number = t1.x - t0.x;
      const ez: number = t1.z - t0.z;
      const len: number = hypotBinary64(ez, ex);
      // Edge length may overflow on extreme radii.
      if (len === 0 || len === Infinity)
        throw new RangeError("Round primitive hull side is degenerate");
      const nx: number = ez / len;
      const nz: number = -ex / len;
      const offset: number = nx * t0.x + nz * t0.z;
      if (offset < depth) depth = offset;
      faces[2 + s] = {
        normal: { x: nx, y: 0, z: nz },
        offset,
        loop: [t0, t1, bot[next]!, bot[s]!],
      };
    }
    if (depth <= 0)
      throw new RangeError("Round primitive hull has nonpositive depth");
    const hull: IAutoMoviePhysicalHullFaces.IHull = {
      faces,
      vertices,
      centre: { x: 0, y: 0, z: 0 },
      radius: hullRadius,
      depth,
      buried: 0,
      tolerance,
    };
    installPhysicalHullTables(hull);
    return hull;
  }

  const apex: IAutoMovieVector3 = { x: 0, y: -halfH, z: 0 };
  const vertices: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(sides + 1);
  const topDy: number = (2 * halfH) / (sides + 1);
  const cy: number = halfH - topDy;
  const centre: IAutoMovieVector3 = { x: 0, y: cy, z: 0 };
  let hullRadius: number = halfH + cy;
  for (let s: number = 0; s < sides; ++s) {
    const t: IAutoMovieVector3 = top[s]!;
    vertices[s] = t;
    const dist: number = hypotBinary64(t.x, topDy, t.z);
    if (dist > hullRadius) hullRadius = dist;
  }
  vertices[sides] = apex;

  const faces: IAutoMoviePhysicalHullFaces.IFace[] =
    new Array<IAutoMoviePhysicalHullFaces.IFace>(sides + 1);
  faces[0] = {
    normal: { x: 0, y: 1, z: 0 },
    offset: halfH,
    loop: topLoop,
  };
  let depth: number = topDy;
  for (let s: number = 0; s < sides; ++s) {
    const next: number = s + 1 < sides ? s + 1 : 0;
    const t0: IAutoMovieVector3 = top[s]!;
    const t1: IAutoMovieVector3 = top[next]!;
    const rx: number = (t1.z - t0.z) * height;
    const ry: number = t1.x * t0.z - t1.z * t0.x;
    const rz: number = -(t1.x - t0.x) * height;
    const len: number = hypotBinary64(rx, ry, rz);
    // Edge length may overflow on extreme radii.
    if (len === 0 || len === Infinity)
      throw new RangeError("Round primitive hull side is degenerate");
    const nx: number = rx / len;
    const ny: number = ry / len;
    const nz: number = rz / len;
    const offset: number = -ny * halfH;
    const d: number = offset - ny * cy;
    if (d < depth) depth = d;
    faces[1 + s] = {
      normal: { x: nx, y: ny, z: nz },
      offset,
      loop: [t0, t1, apex],
    };
  }
  if (depth <= 0)
    throw new RangeError("Round primitive hull has nonpositive depth");
  const hull: IAutoMoviePhysicalHullFaces.IHull = {
    faces,
    vertices,
    centre,
    radius: hullRadius,
    depth,
    buried: 0,
    tolerance,
  };
  installPhysicalHullTables(hull);
  return hull;
}
