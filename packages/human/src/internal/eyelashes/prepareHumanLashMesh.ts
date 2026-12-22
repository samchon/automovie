import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IHumanLashMesh } from "./IHumanLashMesh";
import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashSet } from "./IHumanLashSet";
import type { IHumanLashShafts } from "./IHumanLashShafts";
import { turnHumanLash } from "./turnHumanLash";

/**
 * Build draw buffers for one side's lashes.
 *
 * A shaft is planar, so its frame is exact without transport: at each
 * centreline point the in-plane normal is the direction `turnHumanLash`
 * gives turned a quarter towards the outward axis, and the binormal is the
 * plane's fixed normal. A tube places `SIDES` corners round each point on
 * those two axes, duplicating the first so texture coordinates do not wrap;
 * a ribbon places one corner on each side along the binormal, the margin's
 * direction, so it faces the viewer from the front, above and below and is
 * seen edge-on in profile. The radius holds from the root to the law's
 * taper start, then falls linearly to its tip fraction.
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
      }
    for (let k: number = 0; k < segments; ++k)
      for (let j: number = 0; j < bands; ++j) {
        const a: number = base + k * corners + j;
        const b: number = a + 1;
        const c: number = a + corners + 1;
        const d: number = a + corners;
        indices[triangle] = a;
        indices[triangle + 1] = b;
        indices[triangle + 2] = c;
        indices[triangle + 3] = a;
        indices[triangle + 4] = c;
        indices[triangle + 5] = d;
        triangle += 6;
      }
  }
  // Ring angles and radii are fixed by each lash's law.
  const cosines: Float64Array = new Float64Array(corners);
  const sines: Float64Array = new Float64Array(corners);
  for (let j: number = 0; j < corners; ++j) {
    const angle: number = representation === "tube"
      ? (2 * Math.PI * j) / SIDES
      : 0;
    cosines[j] = Math.cos(angle);
    sines[j] = representation === "tube" ? Math.sin(angle) : 2 * j - 1;
  }
  const radii: Float64Array = new Float64Array(set.count * rings);
  const turnSin: Float64Array = new Float64Array(set.count * rings);
  const turnCos: Float64Array = new Float64Array(set.count * rings);
  let lash: number = 0;
  for (const row of set.rows) {
    const { taper, curvatureRatio }: IHumanLashRow["law"] = row.law;
    for (const root of row.roots) {
      for (let k: number = 0; k < rings; ++k) {
        const x: number = k / segments;
        // Proximal-full distal-sharp taper (SamG-Coder/HumanGenProc@63a1591eea,
        // crates/procedural/src/brows.rs:124, MIT): exact 1 at root, exact
        // `taper` at tip, monotonically non-increasing along the shaft.
        const shape: number =
          k === segments
            ? 0
            : AutoMovieGeometryMath.pow(
                Math.max(0, 1 - AutoMovieGeometryMath.pow(x, 2.25)),
                0.82,
              );
        const slot: number = lash * rings + k;
        radii[slot] = root.radius * (taper + (1 - taper) * shape);
        const psi: number = turnHumanLash(root.lift, root.curl, curvatureRatio, x);
        turnSin[slot] = Math.sin(psi);
        turnCos[slot] = Math.cos(psi);
      }
      ++lash;
    }
  }
  return {
    representation,
    positions,
    normals,
    uvs,
    indices,
    write(shafts: IHumanLashShafts): void {
      const { points, planes }: IHumanLashShafts = shafts;
      if (
        points.length !== 3 * set.count * rings || planes.length !== 6 * set.count
      )
        throw new RangeError("Lash shafts do not match the mesh");
      for (let index: number = 0; index < set.count; ++index) {
        const gx: number = planes[6 * index]!;
        const gy: number = planes[6 * index + 1]!;
        const gz: number = planes[6 * index + 2]!;
        const ax: number = planes[6 * index + 3]!;
        const ay: number = planes[6 * index + 4]!;
        const az: number = planes[6 * index + 5]!;
        // The plane normal g x a, a unit vector for orthonormal g and a.
        const bx: number = gy * az - gz * ay;
        const by: number = gz * ax - gx * az;
        const bz: number = gx * ay - gy * ax;
        for (let k: number = 0; k < rings; ++k) {
          const ring: number = index * rings + k;
          const sinPsi: number = turnSin[ring]!;
          const cosPsi: number = turnCos[ring]!;
          const nx: number = -sinPsi * gx + cosPsi * ax;
          const ny: number = -sinPsi * gy + cosPsi * ay;
          const nz: number = -sinPsi * gz + cosPsi * az;
          const radius: number = radii[ring]!;
          const px: number = points[3 * ring]!;
          const py: number = points[3 * ring + 1]!;
          const pz: number = points[3 * ring + 2]!;
          for (let j: number = 0; j < corners; ++j) {
            const vertex: number = 3 * ((index * rings + k) * corners + j);
            const c: number = cosines[j]!;
            const s: number = sines[j]!;
            if (representation === "tube") {
              const ox: number = c * nx + s * bx;
              const oy: number = c * ny + s * by;
              const oz: number = c * nz + s * bz;
              positions[vertex] = px + radius * ox;
              positions[vertex + 1] = py + radius * oy;
              positions[vertex + 2] = pz + radius * oz;
              normals[vertex] = ox;
              normals[vertex + 1] = oy;
              normals[vertex + 2] = oz;
            } else {
              positions[vertex] = px + radius * s * bx;
              positions[vertex + 1] = py + radius * s * by;
              positions[vertex + 2] = pz + radius * s * bz;
              normals[vertex] = nx;
              normals[vertex + 1] = ny;
              normals[vertex + 2] = nz;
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
