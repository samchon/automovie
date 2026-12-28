import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanLashMesh } from "./IHumanLashMesh";
import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashSet } from "./IHumanLashSet";
import type { IHumanLashShafts } from "./IHumanLashShafts";
import { taperHumanLash } from "./taperHumanLash";

/**
 * Build draw buffers for one side's lashes.
 *
 * A shaft bends to one side of the line from its root to its tip, so the normal
 * of that bend is the same axis along the whole shaft. A tube places `SIDES`
 * corners round each point, duplicating the first so texture coordinates do not
 * wrap. A ribbon places one corner on each side along that axis.
 *
 * @param set The lashes.
 * @param representation Tubes or ribbons.
 * @returns Buffers to refill from each pose.
 */
export function prepareHumanLashMesh(
  set: IHumanLashSet,
  representation: "tube" | "ribbon",
): IHumanLashMesh {
  const segments: number = set.segments;
  const rings: number = segments + 1;
  const corners: number = representation === "tube" ? SIDES + 1 : 2;
  const perLash: number = rings * corners;
  const vertexCount: number = set.count * perLash;
  const positions: Float32Array = new Float32Array(3 * vertexCount);
  const normals: Float32Array = new Float32Array(3 * vertexCount);
  const uvs: Float32Array = new Float32Array(2 * vertexCount);
  const bands: number = corners - 1;
  const indices: Uint32Array = new Uint32Array(
    6 * set.count * segments * bands,
  );
  let triangle: number = 0;
  for (let lash: number = 0; lash < set.count; ++lash) {
    const base: number = lash * perLash;
    for (let k: number = 0; k < rings; ++k)
      for (let j: number = 0; j < corners; ++j) {
        const vertex: number = base + k * corners + j;
        uvs[2 * vertex] = j / bands;
        uvs[2 * vertex + 1] = k / segments;
        if (k === segments || j === bands) continue;
        const next: number = vertex + corners;
        indices.set(
          [vertex, vertex + 1, next + 1, vertex, next + 1, next],
          triangle,
        );
        triangle += 6;
      }
  }
  const radii: number[] = set.rows.flatMap((row: IHumanLashRow): number[] =>
    row.roots.map((root: IHumanLashRoot): number => root.radius),
  );
  const taper: number[] = Array.from(
    { length: rings },
    (_: unknown, k: number): number => taperHumanLash(k / segments),
  );
  const turns = Array.from({ length: corners }, (_, j): [number, number] => {
    const angle: number = representation === "tube" ? 2 * Math.PI * j / SIDES : Math.PI * (j - 0.5);
    return [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)];
  });
  return {
    representation,
    positions,
    normals,
    uvs,
    indices,
    write({ points }: IHumanLashShafts): void {
      const { hypot }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
      if (points.length !== 3 * set.count * rings)
        throw new RangeError("Lash shafts do not match the mesh");
      let vertex: number = 0;
      for (let lash: number = 0; lash < set.count; ++lash) {
        const start: number = 3 * lash * rings;
        const end: number = start + 3 * segments;
        let x: number = points[start]!;
        let y: number = points[start + 1]!;
        let z: number = points[start + 2]!;
        let nextX: number = points[start + 3]!;
        let nextY: number = points[start + 4]!;
        let nextZ: number = points[start + 5]!;
        // Both end segments fix the bend plane. On short shafts their
        // stations overlap. Keep the last two for the tangent walk.
        const tailX: number = segments === 1 ? x : segments === 2 ? nextX : points[end - 3]!;
        const tailY: number = segments === 1 ? y : segments === 2 ? nextY : points[end - 2]!;
        const tailZ: number = segments === 1 ? z : segments === 2 ? nextZ : points[end - 1]!;
        const tipX: number = segments === 1 ? nextX : points[end]!;
        const tipY: number = segments === 1 ? nextY : points[end + 1]!;
        const tipZ: number = segments === 1 ? nextZ : points[end + 2]!;
        const px: number = nextX - x;
        const py: number = nextY - y;
        const pz: number = nextZ - z;
        const qx: number = tipX - tailX;
        const qy: number = tipY - tailY;
        const qz: number = tipZ - tailZ;
        let mx: number = py * qz - pz * qy;
        let my: number = pz * qx - px * qz;
        let mz: number = px * qy - py * qx;
        const pLen: number = hypot(px, py, pz);
        const qLen: number = hypot(qx, qy, qz);
        if (hypot(mx, my, mz) <= 1e-12 * pLen * qLen) {
          // A straight or antiparallel shaft has no unique bend plane; choose an orthogonal axis.
          const [ax, ay, az]: readonly [number, number, number] =
            pLen > 0 && Math.abs(px) < 0.6 * pLen ? [1, 0, 0] : [0, 1, 0];
          mx = py * az - pz * ay;
          my = pz * ax - px * az;
          mz = px * ay - py * ax;
        }
        let prevX: number = x;
        let prevY: number = y;
        let prevZ: number = z;
        for (let k: number = 0; k < rings; ++k) {
          const tx: number = nextX - prevX;
          const ty: number = nextY - prevY;
          const tz: number = nextZ - prevZ;
          // Out of the bend, then square to that and the shaft.
          let nx: number = my * tz - mz * ty;
          let ny: number = mz * tx - mx * tz;
          let nz: number = mx * ty - my * tx;
          let size: number = hypot(nx, ny, nz) || 1;
          nx /= size;
          ny /= size;
          nz /= size;
          let bx: number = ty * nz - tz * ny;
          let by: number = tz * nx - tx * nz;
          let bz: number = tx * ny - ty * nx;
          size = hypot(bx, by, bz) || 1;
          bx /= size;
          by /= size;
          bz /= size;
          const radius: number = radii[lash]! * taper[k]!;
          for (let j: number = 0; j < corners; ++j) {
            const [c, s] = turns[j]!;
            const dx: number = c * nx + s * bx;
            const dy: number = c * ny + s * by;
            const dz: number = c * nz + s * bz;
            positions[vertex] = x + radius * dx;
            positions[vertex + 1] = y + radius * dy;
            positions[vertex + 2] = z + radius * dz;
            normals[vertex] = representation === "tube" ? dx : nx;
            normals[vertex + 1] = representation === "tube" ? dy : ny;
            normals[vertex + 2] = representation === "tube" ? dz : nz;
            vertex += 3;
          }
          if (k === segments) break;
          prevX = x;
          prevY = y;
          prevZ = z;
          x = nextX;
          y = nextY;
          z = nextZ;
          if (k + 2 < segments - 1) {
            const offset: number = start + 3 * (k + 2);
            nextX = points[offset]!;
            nextY = points[offset + 1]!;
            nextZ = points[offset + 2]!;
          } else if (k + 2 === segments - 1) {
            nextX = tailX;
            nextY = tailY;
            nextZ = tailZ;
          } else {
            nextX = tipX;
            nextY = tipY;
            nextZ = tipZ;
          }
        }
      }
    },
  };
}

/**
 * ESTIMATE: corners round a tube. Four keep the silhouette within
 * `1 - cos(45 deg)`, about 29 percent of the radius, of a circle's from every
 * direction.
 */
const SIDES: number = 4;
