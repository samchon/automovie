import { AutoMovieCoreGeometry } from "@automovie/core";
import type {
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieDetailedMeshRayHit,
  IAutoMovieMeshRayQueryOptions,
} from "@automovie/interface";

import { GARMENT_WINDING_DIRECTIONS } from "./GARMENT_WINDING_DIRECTIONS";
import type { IGarmentShellBinding } from "./IGarmentShellBinding";
import type { IGarmentWearerTopology } from "./IGarmentWearerTopology";
import type { IGarmentWitnessHit } from "./IGarmentWitnessHit";
import { countGarmentCrossings } from "./countGarmentCrossings";
import { isGarmentWearerClosed } from "./isGarmentWearerClosed";

/**
 * Prepare one outward ray per sampled skin triangle and read its surfaces in
 * each pose.
 *
 * A ray starts at its triangle's centroid and follows the wound unit normal.
 * That normal must agree with the smooth normal at the centroid, the sum of
 * the corners' point normals. A triangle without area or turned against it is
 * folded or collapsed and casts nothing.
 *
 * Over the closed segment from zero to `maximum` metres the ray keeps its
 * nearest surfaces among the other distinct skin triangles and every shell
 * whose binding is given. Surfaces within 1e-9 m of the nearest one tie with
 * it, which keeps both neighbours of a shared edge. A shell triangle is
 * aligned when its wound normal agrees with the sum of the smooth skin normals
 * at its three anchor points.
 *
 * Where the nearest surfaces include the inner side of a shell triangle, the
 * reader also asks whether other skin encloses the sample, however deep that
 * flesh reaches: whether the winding number of the wound skin just above the
 * sample reaches one half in magnitude (Jacobson, Kavan and Sorkine-Hornung
 * 2013). Both orientations count, as in Core's winding query. On closed skin,
 * see `isGarmentWearerClosed`, the signed crossing count of the sample's own
 * unbounded ray is that winding number. On open skin a single ray can enter
 * through an opening, so the reader averages the counts of the rays along
 * `GARMENT_WINDING_DIRECTIONS` from the midpoint between the sample and that
 * surface instead.
 *
 * Preparation indexes every distinct skin triangle once at the wearer
 * positions. Each reading refits that index to the measured skin, whose hits
 * equal those of a fresh index, and indexes only the shell triangles near the
 * samples. On open skin, each sample read for enclosure casts sixteen more
 * rays. Results follow the sample order.
 */
export function prepareGarmentWitnesses(
  topology: IGarmentWearerTopology,
  positions: ArrayLike<number>,
  samples: readonly number[],
  maximum: number,
): (
  skin: ArrayLike<number>,
  normals: Float64Array,
  shells: readonly (IGarmentShellBinding | null)[],
  layers: readonly ArrayLike<number>[],
) => IGarmentWitnessHit[] {
  if (samples.length === 0) return (): IGarmentWitnessHit[] => [];
  const { corners, faces, distinct, physical }: IGarmentWearerTopology = topology;
  const ordinals: Int32Array = new Int32Array(distinct.length).fill(-1);
  const indices: number[] = [];
  for (let t: number = 0; t < distinct.length; ++t) {
    if (!distinct[t]) continue;
    ordinals[t] = indices.length / 3;
    indices.push(corners[3 * t]!, corners[3 * t + 1]!, corners[3 * t + 2]!);
  }
  const closed: boolean = isGarmentWearerClosed(topology);
  const current: number[] = Array.from(positions);
  const refit: (positions: readonly number[]) => IAutoMovieDetailedMeshRayCaster =
    AutoMovieCoreGeometry.createMeshRayRefitter({
      positions: current,
      indices,
      normals: null,
      uvs: null,
      skin: null,
    });

  return (
    skin: ArrayLike<number>,
    normals: Float64Array,
    shells: readonly (IGarmentShellBinding | null)[],
    layers: readonly ArrayLike<number>[],
  ): IGarmentWitnessHit[] => {
    for (let i: number = 0; i < current.length; ++i) current[i] = skin[i]!;
    const body: IAutoMovieDetailedMeshRayCaster = refit(current);

    // Every tested segment stays in the bounds of the sampled triangles
    // expanded by its length. Clip only on a common outside half-space:
    // a triangle crossing the box may have all its vertices outside it.
    // Keep an outward rounding allowance for centroid sums and ray scaling.
    const low: number[] = [Infinity, Infinity, Infinity];
    const high: number[] = [-Infinity, -Infinity, -Infinity];
    for (const sample of samples)
      for (let i: number = 3 * sample; i < 3 * sample + 3; ++i)
        for (let axis: number = 0; axis < 3; ++axis) {
          const value: number = skin[3 * corners[i]! + axis]!;
          low[axis] = Math.min(low[axis]!, value);
          high[axis] = Math.max(high[axis]!, value);
        }
    for (let axis: number = 0; axis < 3; ++axis) {
      const span: number = Math.max(Math.abs(low[axis]!), Math.abs(high[axis]!)) +
        maximum;
      const reach: number = maximum + 8 * Number.EPSILON * span;
      low[axis]! -= reach;
      high[axis]! += reach;
    }
    const points: number[] = [];
    const triangles: number[] = [];
    const owners: number[] = [];
    const aligned: boolean[] = [];
    shells.forEach((
      binding: IGarmentShellBinding | null,
      shell: number,
    ): void => {
      if (binding === null) return;
      const xyz: ArrayLike<number> = layers[shell]!;
      const { sources, partners, blends, anchored }: IGarmentShellBinding = binding;
      const outside: Uint8Array = new Uint8Array(binding.count);
      const rows: Int32Array = new Int32Array(binding.count);
      for (let i: number = 0; i < outside.length; ++i) {
        const x: number = xyz[3 * i]!;
        const y: number = xyz[3 * i + 1]!;
        const z: number = xyz[3 * i + 2]!;
        outside[i] = (x < low[0]! ? 1 : x > high[0]! ? 2 : 0) |
          (y < low[1]! ? 4 : y > high[1]! ? 8 : 0) |
          (z < low[2]! ? 16 : z > high[2]! ? 32 : 0);
      }
      const wound: Int32Array = binding.triangles;
      for (let i: number = 0; i < wound.length; i += 3) {
        const a: number = wound[i]!;
        const b: number = wound[i + 1]!;
        const c: number = wound[i + 2]!;
        if ((outside[a]! & outside[b]! & outside[c]!) !== 0) continue;
        // Smooth skin normal at each anchor point, as the placement reads it.
        let sx: number = 0;
        let sy: number = 0;
        let sz: number = 0;
        for (const k of [a, b, c]) {
          if (!anchored[k]) continue;
          const p: number = 3 * physical[sources[k]!]!;
          const q: number = 3 * physical[partners[k]!]!;
          const w: number = blends[k]!;
          sx += normals[p]! * (1 - w) + normals[q]! * w;
          sy += normals[p + 1]! * (1 - w) + normals[q + 1]! * w;
          sz += normals[p + 2]! * (1 - w) + normals[q + 2]! * w;
        }
        const ux: number = xyz[3 * b]! - xyz[3 * a]!;
        const uy: number = xyz[3 * b + 1]! - xyz[3 * a + 1]!;
        const uz: number = xyz[3 * b + 2]! - xyz[3 * a + 2]!;
        const vx: number = xyz[3 * c]! - xyz[3 * a]!;
        const vy: number = xyz[3 * c + 1]! - xyz[3 * a + 1]!;
        const vz: number = xyz[3 * c + 2]! - xyz[3 * a + 2]!;
        aligned.push((uy * vz - uz * vy) * sx + (uz * vx - ux * vz) * sy + (ux * vy - uy * vx) * sz > 0);
        owners.push(shell);
        for (const row of [a, b, c]) {
          if (rows[row] === 0) {
            points.push(xyz[3 * row]!, xyz[3 * row + 1]!, xyz[3 * row + 2]!);
            rows[row] = points.length / 3;
          }
          triangles.push(rows[row]! - 1);
        }
      }
    });
    const cover: IAutoMovieDetailedMeshRayCaster | null = triangles.length === 0
      ? null
      : AutoMovieCoreGeometry.createMeshRayCaster({
          positions: points,
          indices: triangles,
          normals: null,
          uvs: null,
          skin: null,
        });

    let sampled: number = -1;
    const options: IAutoMovieMeshRayQueryOptions = {
      acceptTriangle: (triangle: number): boolean => triangle !== sampled,
    };
    const origin: number[] = [0, 0, 0];
    const direction: number[] = [0, 0, 0];
    const middle: number[] = [0, 0, 0];
    return samples.map((triangle: number): IGarmentWitnessHit => {
      const a: number = 3 * corners[3 * triangle]!;
      const b: number = 3 * corners[3 * triangle + 1]!;
      const c: number = 3 * corners[3 * triangle + 2]!;
      const ux: number = skin[b]! - skin[a]!;
      const uy: number = skin[b + 1]! - skin[a + 1]!;
      const uz: number = skin[b + 2]! - skin[a + 2]!;
      const vx: number = skin[c]! - skin[a]!;
      const vy: number = skin[c + 1]! - skin[a + 1]!;
      const vz: number = skin[c + 2]! - skin[a + 2]!;
      const nx: number = uy * vz - uz * vy;
      const ny: number = uz * vx - ux * vz;
      const nz: number = ux * vy - uy * vx;
      const length: number = Math.hypot(nx, ny, nz);
      let smooth: number = 0;
      for (let j: number = 0; j < 3; ++j) {
        const p: number = 3 * faces[3 * triangle + j]!;
        smooth += nx * normals[p]! + ny * normals[p + 1]! + nz * normals[p + 2]!;
      }
      const result: IGarmentWitnessHit = {
        degenerate: !(length > 0 && smooth > 0),
        enclosed: false,
        distance: null,
        owners: [],
        fronts: [],
        aligned: [],
      };
      if (result.degenerate) return result;
      origin[0] = (skin[a]! + skin[b]! + skin[c]!) / 3;
      origin[1] = (skin[a + 1]! + skin[b + 1]! + skin[c + 1]!) / 3;
      origin[2] = (skin[a + 2]! + skin[b + 2]! + skin[c + 2]!) / 3;
      direction[0] = nx / length;
      direction[1] = ny / length;
      direction[2] = nz / length;
      sampled = ordinals[triangle]!;
      const layer: IAutoMovieDetailedMeshRayHit[] =
        cover === null ? [] : cover.allHits(origin, direction, maximum, 0);
      // Only a closed skin with a possible inner shell hit uses the full
      // outward ray for winding. Otherwise skin beyond the first layer's
      // tie interval cannot contribute to the nearest surfaces.
      const firstLayer: number = layer[0]?.distance ?? Infinity;
      const limit: number = Math.min(maximum, firstLayer + 1e-9);
      let reach: number = limit;
      if (closed)
        for (const hit of layer) {
          if (hit.distance > limit) break;
          if (!hit.frontFacing) {
            reach = Infinity;
            break;
          }
        }
      const flesh: IAutoMovieDetailedMeshRayHit[] =
        body.allHits(origin, direction, reach, 0, options);
      const nearest: number = Math.min(flesh[0]?.distance ?? Infinity, firstLayer);
      if (!(nearest <= maximum)) return result;
      result.distance = nearest;
      const tied: number = Math.min(maximum, nearest + 1e-9);
      for (const hit of flesh) {
        if (hit.distance > tied) break;
        result.owners.push(-1);
        result.fronts.push(hit.frontFacing);
        result.aligned.push(false);
      }
      let inner: boolean = false;
      for (const hit of layer) {
        if (hit.distance > tied) break;
        result.owners.push(owners[hit.triangle]!);
        result.fronts.push(hit.frontFacing);
        result.aligned.push(aligned[hit.triangle]!);
        if (!hit.frontFacing) inner = true;
      }
      if (!inner) return result;
      if (closed) result.enclosed = Math.abs(countGarmentCrossings(flesh)) >= 1;
      else {
        // No skin lies between the sample and the nearest surface.
        middle[0] = origin[0]! + direction[0]! * nearest / 2;
        middle[1] = origin[1]! + direction[1]! * nearest / 2;
        middle[2] = origin[2]! + direction[2]! * nearest / 2;
        let sum: number = 0;
        for (const way of GARMENT_WINDING_DIRECTIONS)
          sum += countGarmentCrossings(body.allHits(middle, way, Infinity, 0));
        result.enclosed = Math.abs(sum) >= GARMENT_WINDING_DIRECTIONS.length / 2;
      }
      return result;
    });
  };
}
