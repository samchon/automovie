import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
} from "@automovie/interface";

import { resolveHumanHeadCharts } from "../hair-surface/resolveHumanHeadCharts";
import { HUMAN_HAIRLINE_SOFTNESS as SOFT } from "./HUMAN_HAIRLINE_SOFTNESS";
import type { IHumanHairRandom } from "./IHumanHairRandom";
import type { IHumanHairRoots } from "./IHumanHairRoots";
import { createHumanHairRandom } from "./createHumanHairRandom";

/**
 * Plant follicles over the scalp at an even density.
 *
 * Each skin triangle takes its area times the density, rounded by chance, so
 * the count does not depend on how finely the head is meshed. The places are
 * stratified over the triangle. A triangle has a stream of its own, which keeps
 * the rest of the head when a face is reshaped. A shuffle ends it, so a leading
 * share is a thinner cut. The density fades over the soft centimetre of a grown
 * hairline.
 *
 * @reference [HumanGenProc](https://github.com/SamG-Coder/HumanGenProc): the triangles of the
 *   scalp and the density test of its sampling, ported. It fades the density over 6 mm, which
 *   reads as the rim of a cap
 *
 * @param skin Rest body in figure metres.
 * @param hairline Distance inside the hairline at a point, metres.
 * @param density Follicles per square metre.
 * @param seed The person's seed.
 * @throws {Error} When the head has no skin inside the hairline.
 */
export function plantHumanHairRoots(
  skin: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "coordinates" | "owners">,
  hairline: (point: AutoMovieVector3Tuple) => number,
  density: number,
  seed: number,
): IHumanHairRoots {
  const charts: ReadonlySet<number> = resolveHumanHeadCharts(skin.owners);
  const { positions, indices }: IAutoMovieMesh = skin.bodyMesh;
  if (!indices || skin.coordinates.length !== positions.length)
    throw new Error("Scalp requires indexed skin and material coordinates.");
  const vertices: number = positions.length / 3;
  // The hairline of every vertex of the head's wall, minus infinity elsewhere.
  const inside: Float64Array = new Float64Array(vertices).fill(-Infinity);
  for (let v: number = 0; v < vertices; ++v)
    if (charts.has(skin.coordinates[3 * v]!))
      inside[v] =
        hairline([positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!]);

  const faces: number[] = [];
  const crosses: number[] = [];
  const normals: Float64Array = new Float64Array(positions.length);
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    if (Math.min(inside[a]!, inside[b]!, inside[c]!) === -Infinity) continue;
    const ux: number = positions[3 * b]! - positions[3 * a]!;
    const uy: number = positions[3 * b + 1]! - positions[3 * a + 1]!;
    const uz: number = positions[3 * b + 2]! - positions[3 * a + 2]!;
    const vx: number = positions[3 * c]! - positions[3 * a]!;
    const vy: number = positions[3 * c + 1]! - positions[3 * a + 1]!;
    const vz: number = positions[3 * c + 2]! - positions[3 * a + 2]!;
    // The field rises about as fast as a point moves, so a triangle farther
    // outside than its own size holds no hair.
    if (
      Math.max(inside[a]!, inside[b]!, inside[c]!) <
        -REACH - Math.sqrt(ux * ux + uy * uy + uz * uz) - Math.sqrt(vx * vx + vy * vy + vz * vz)
    )
      continue;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    faces.push(i);
    crosses.push(Math.sqrt(nx * nx + ny * ny + nz * nz));
    for (const vertex of [a, b, c]) {
      normals[3 * vertex]! += nx;
      normals[3 * vertex + 1]! += ny;
      normals[3 * vertex + 2]! += nz;
    }
  }

  const places: number[] = [];
  const outward: number[] = [];
  const edges: number[] = [];
  const keys: number[] = [];
  const place: AutoMovieVector3Tuple = [0, 0, 0];
  for (let f: number = 0; f < faces.length; ++f) {
    const i: number = faces[f]!;
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const bx: number = positions[b]!;
    const by: number = positions[b + 1]!;
    const bz: number = positions[b + 2]!;
    const cx: number = positions[c]!;
    const cy: number = positions[c + 1]!;
    const cz: number = positions[c + 2]!;
    const nax: number = normals[a]!;
    const nay: number = normals[a + 1]!;
    const naz: number = normals[a + 2]!;
    const nbx: number = normals[b]!;
    const nby: number = normals[b + 1]!;
    const nbz: number = normals[b + 2]!;
    const ncx: number = normals[c]!;
    const ncy: number = normals[c + 1]!;
    const ncz: number = normals[c + 2]!;
    const random: IHumanHairRandom = createHumanHairRandom(
      Math.imul(i / 3 + 1, GOLDEN) ^ Math.imul(seed, GOLDEN),
    );
    const count: number = Math.floor(
      0.5 * density * crosses[f]! + random.next(),
    );
    for (let k: number = 0; k < count; ++k) {
      const r: number = Math.sqrt((k + random.next()) / count);
      const s: number = r * random.next();
      const keep: number = random.next();
      const wa: number = 1 - r;
      const wb: number = r - s;
      const px: number = wa * ax + wb * bx + s * cx;
      const py: number = wa * ay + wb * by + s * cy;
      const pz: number = wa * az + wb * bz + s * cz;
      place[0] = px;
      place[1] = py;
      place[2] = pz;
      const edge: number = hairline(place);
      if (keep >= U.smoothstepBetween(-REACH, SOFT, edge)) continue;
      places.push(px, py, pz);
      const nx: number = wa * nax + wb * nbx + s * ncx;
      const ny: number = wa * nay + wb * nby + s * ncy;
      const nz: number = wa * naz + wb * nbz + s * ncz;
      const size: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
      outward.push(nx / size, ny / size, nz / size);
      edges.push(edge);
      keys.push(random.key());
    }
  }
  const count: number = edges.length;
  if (count === 0)
    throw new Error("The head has no scalp inside its hairline.");

  const order: Uint32Array = Uint32Array.from(
    { length: count },
    (_: unknown, i: number): number => i,
  );
  const random: IHumanHairRandom = createHumanHairRandom(SHUFFLE);
  for (let i: number = count - 1; i > 0; --i) {
    const j: number = Math.floor(random.next() * (i + 1));
    const held: number = order[i]!;
    order[i] = order[j]!;
    order[j] = held;
  }
  const at = (source: readonly number[]): Float64Array => {
    const result: Float64Array = new Float64Array(3 * count);
    for (let i: number = 0; i < count; ++i)
      for (let axis: number = 0; axis < 3; ++axis)
        result[3 * i + axis] = source[3 * order[i]! + axis]!;
    return result;
  };
  return {
    count,
    positions: at(places),
    normals: at(outward),
    edges: Float64Array.from(order, (i: number): number => edges[i]!),
    keys: Uint32Array.from(order, (i: number): number => keys[i]!),
  };
}

/** Skin farther outside the hairline than this grows nothing, metres. */
const REACH: number = 0.0025;

/** Seed multiplier of the source, 2^32 over the golden ratio. */
const GOLDEN: number = 0x9e3779b9;

/** Seed of the source's shuffle. */
const SHUFFLE: number = 0xb14e0511;
