import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanLashMesh } from "./IHumanLashMesh";
import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashSet } from "./IHumanLashSet";
import type { IHumanLashShafts } from "./IHumanLashShafts";

/**
 * Build draw buffers for one side's lashes.
 *
 * A shaft bends to one side of the line from its root to its tip, so the normal
 * of that bend is the same axis along the whole shaft. A tube places `SIDES`
 * corners round each point, duplicating the first so texture coordinates do not
 * wrap. A ribbon places one corner on each side along that axis.
 *
 * The radius falls to a fine tip by the taper of `attach` in HumanGenProc's
 * crates/procedural/src/brows.rs at 63a1591e (MIT, Copyright (c) 2026
 * SamG-Coder and contributors).
 *
 * @param set The lashes.
 * @param representation Tubes or ribbons.
 * @returns Buffers to refill from each pose.
 */
export function prepareHumanLashMesh(
  set: IHumanLashSet,
  representation: "tube" | "ribbon",
): IHumanLashMesh {
  const { pow }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  const segments: number = set.segments;
  const rings: number = segments + 1;
  const corners: number = representation === "tube" ? SIDES + 1 : 2;
  const perLash: number = rings * corners;
  const vertexCount: number = set.count * perLash;
  const positions: Float32Array = new Float32Array(3 * vertexCount);
  const normals: Float32Array = new Float32Array(3 * vertexCount);
  const uvs: Float32Array = new Float32Array(2 * vertexCount);
  const bands: number = corners - 1;
  const indices: Uint32Array = new Uint32Array(6 * set.count * segments * bands);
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
        indices.set([vertex, vertex + 1, next + 1, vertex, next + 1, next], triangle);
        triangle += 6;
      }
  }
  const radii: number[] = set.rows.flatMap((row: IHumanLashRow): number[] =>
    row.roots.map((root: IHumanLashRoot): number => root.radius));
  const taper: number[] = Array.from({ length: rings }, (_: unknown, k: number): number =>
    0.035 + 0.965 * pow(Math.max(0, 1 - pow(k / segments, 2.25)), 0.82));
  return {
    representation,
    positions,
    normals,
    uvs,
    indices,
    write({ points }: IHumanLashShafts): void {
      if (points.length !== 3 * set.count * rings)
        throw new RangeError("Lash shafts do not match the mesh");
      const read = (ring: number, axis: number): number => points[3 * ring + axis]!;
      let vertex: number = 0;
      for (let lash: number = 0; lash < set.count; ++lash) {
        const root: number = lash * rings;
        const tip: number = root + segments;
        // The bend's normal, square to the first piece and the last.
        const [px, py, pz]: number[] = [0, 1, 2].map((k: number): number => read(root + 1, k) - read(root, k));
        const [qx, qy, qz]: number[] = [0, 1, 2].map((k: number): number => read(tip, k) - read(tip - 1, k));
        const mx: number = py! * qz! - pz! * qy!;
        const my: number = pz! * qx! - px! * qz!;
        const mz: number = px! * qy! - py! * qx!;
        for (let k: number = 0; k < rings; ++k) {
          const ring: number = root + k;
          const before: number = Math.max(root, ring - 1);
          const after: number = Math.min(tip, ring + 1);
          const tx: number = read(after, 0) - read(before, 0);
          const ty: number = read(after, 1) - read(before, 1);
          const tz: number = read(after, 2) - read(before, 2);
          // Out of the bend, then square to that and the shaft.
          let nx: number = my * tz - mz * ty;
          let ny: number = mz * tx - mx * tz;
          let nz: number = mx * ty - my * tx;
          let size: number = Math.hypot(nx, ny, nz) || 1;
          nx /= size;
          ny /= size;
          nz /= size;
          let bx: number = ty * nz - tz * ny;
          let by: number = tz * nx - tx * nz;
          let bz: number = tx * ny - ty * nx;
          size = Math.hypot(bx, by, bz) || 1;
          bx /= size;
          by /= size;
          bz /= size;
          const radius: number = radii[lash]! * taper[k]!;
          for (let j: number = 0; j < corners; ++j) {
            const turn: number = representation === "tube" ? 2 * Math.PI * j / SIDES : Math.PI * (j - 0.5);
            const c: number = Math.cos(turn);
            const s: number = Math.sin(turn);
            const out: number[] = [c * nx + s * bx, c * ny + s * by, c * nz + s * bz];
            const lit: number[] = representation === "tube" ? out : [nx, ny, nz];
            for (let axis: number = 0; axis < 3; ++axis) {
              positions[vertex] = read(ring, axis) + radius * out[axis]!;
              normals[vertex++] = lit[axis]!;
            }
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
