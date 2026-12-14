import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PHYSICAL_HULL_COORDS } from "./PHYSICAL_HULL_COORDS";
import { physicalHullEdges } from "./physicalHullEdges";
import { physicalHullFlat } from "./physicalHullFlat";

/**
 * Reduce a hull's vertices, bounding sphere and face distances.
 *
 * Both producers use the same reduction order.
 */
export function summarizePhysicalHullFaces(
  points: readonly IAutoMovieVector3[],
  faces: IAutoMoviePhysicalHullFaces.IFace[],
  used: readonly boolean[],
  tolerance: number,
  includeTables: boolean = true,
): IAutoMoviePhysicalHullFaces.IHull {
  const vertices: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < points.length; ++i)
    if (used[i]!) vertices.push(points[i]!);
  const vertexCount: number = vertices.length;
  let cx: number = 0;
  let cy: number = 0;
  let cz: number = 0;
  const share: number = 1 / vertexCount;
  for (let i: number = 0; i < vertexCount; ++i) {
    // Preserve scale's three reads/products before the original ordered sums.
    const vertex: IAutoMovieVector3 = vertices[i]!;
    const x: number = vertex.x * share;
    const y: number = vertex.y * share;
    const z: number = vertex.z * share;
    cx += x;
    cy += y;
    cz += z;
  }
  const centre: IAutoMovieVector3 = { x: cx, y: cy, z: cz };
  let radiusSq: number = 0;
  for (let i: number = 0; i < vertexCount; ++i) {
    const vertex: IAutoMovieVector3 = vertices[i]!;
    const dx: number = vertex.x - cx;
    const dy: number = vertex.y - cy;
    const dz: number = vertex.z - cz;
    const sq: number = dx * dx + dy * dy + dz * dz;
    if (sq > radiusSq) radiusSq = sq;
  }
  const radius: number = Math.sqrt(radiusSq);
  const faceCount: number = faces.length;
  let depth: number = faceCount > 0 ? Infinity : 0;
  for (let f: number = 0; f < faceCount; ++f) {
    const face: IAutoMoviePhysicalHullFaces.IFace = faces[f]!;
    const n: IAutoMovieVector3 = face.normal;
    const d: number = face.offset - (n.x * cx + n.y * cy + n.z * cz);
    if (d < depth) depth = d;
  }
  let buried: number = 0;
  if (faceCount > 0) {
    // Hull vertices (`used[i]`) lie on at least one face plane, so only unused
    // interior points can contribute positive burial depth below the surface.
    for (let i: number = 0; i < points.length; ++i) {
      if (used[i]!) continue;
      const p: IAutoMovieVector3 = points[i]!;
      const px: number = p.x;
      const py: number = p.y;
      const pz: number = p.z;
      let outermost: number = -Infinity;
      for (let f: number = 0; f < faceCount; ++f) {
        const face: IAutoMoviePhysicalHullFaces.IFace = faces[f]!;
        const n: IAutoMovieVector3 = face.normal;
        const d: number = n.x * px + n.y * py + n.z * pz - face.offset;
        if (d > outermost) outermost = d;
      }
      if (-outermost > buried) buried = -outermost;
    }
  }
  const hull: IAutoMoviePhysicalHullFaces.IHull & {
    [PHYSICAL_HULL_COORDS]?: Float64Array;
  } = {
    faces,
    vertices,
    centre,
    radius,
    depth,
    buried,
    tolerance,
  };
  if (includeTables) {
    // Derive flat plane/edge tables, unique edge segments and packed GJK
    // coordinates lazily per hull instance so consumers only pay for what they read.
    Object.defineProperty(hull, "flat", {
      enumerable: true,
      configurable: true,
      get(): IAutoMoviePhysicalHullFaces.IFlat {
        const value: IAutoMoviePhysicalHullFaces.IFlat = physicalHullFlat({
          faces,
        });
        Object.defineProperty(hull, "flat", {
          value,
          enumerable: true,
          writable: true,
          configurable: true,
        });
        return value;
      },
      set(value: IAutoMoviePhysicalHullFaces.IFlat | undefined): void {
        Object.defineProperty(hull, "flat", {
          value,
          enumerable: true,
          writable: true,
          configurable: true,
        });
      },
    });
    Object.defineProperty(hull, "edges", {
      enumerable: true,
      configurable: true,
      get(): [IAutoMovieVector3, IAutoMovieVector3][] {
        const value: [IAutoMovieVector3, IAutoMovieVector3][] =
          physicalHullEdges({ faces });
        Object.defineProperty(hull, "edges", {
          value,
          enumerable: true,
          writable: true,
          configurable: true,
        });
        return value;
      },
      set(
        value: [IAutoMovieVector3, IAutoMovieVector3][] | undefined,
      ): void {
        Object.defineProperty(hull, "edges", {
          value,
          enumerable: true,
          writable: true,
          configurable: true,
        });
      },
    });
    if (vertexCount > 0) {
      Object.defineProperty(hull, PHYSICAL_HULL_COORDS, {
        configurable: true,
        get(): Float64Array | undefined {
          const coords: Float64Array = new Float64Array(vertexCount * 3);
          let safeCoords: boolean = true;
          for (let i: number = 0, o: number = 0; i < vertexCount; ++i, o += 3) {
            const v: IAutoMovieVector3 = vertices[i]!;
            coords[o] = v.x;
            coords[o + 1] = v.y;
            coords[o + 2] = v.z;
            if (
              safeCoords &&
              (Math.abs(v.x) >= 1e150 ||
                Math.abs(v.y) >= 1e150 ||
                Math.abs(v.z) >= 1e150)
            )
              safeCoords = false;
          }
          const value: Float64Array | undefined = safeCoords
            ? coords
            : undefined;
          Object.defineProperty(hull, PHYSICAL_HULL_COORDS, { value });
          return value;
        },
      });
    }
  }
  return hull;
}
