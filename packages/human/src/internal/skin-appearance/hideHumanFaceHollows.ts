import { AutoMovieGeometryMeshRayQueryOperations } from "@automovie/geometry";
import type { IAutoMovieMeshRayCaster } from "@automovie/interface";

/**
 * Measure how much of its light every vertex of a face loses to the skin around it.
 *
 * The crease of a lid, the foot of the nose, a nostril and the hollows of an ear see
 * little of what lies round the head. Rays leave a vertex by the cosine of their angle
 * to its normal, so each stands for an equal part of the light that would arrive. One
 * that meets skin loses the more the nearer it does, and nothing from `REACH` on.
 *
 * The share is that of the rest skin and does not follow a pose. A lid hides its own
 * fold only while it is open, so its shares count by half.
 *
 * Rays also see skin that is near without being joined, as the other wall of a nostril is.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the shade of skin that near skin hides, whole inside a fold
 *
 * @param positions Flat rest positions, metres.
 * @param normals Unit normals, aligned with the positions.
 * @param indices Triangles facing outward.
 * @param asked One per vertex that is measured, and two for one of a lid.
 * @returns Hidden share per vertex in `[0, 1]`, zero where none is asked.
 */
export function hideHumanFaceHollows(
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
  indices: ArrayLike<number>,
  asked: Uint8Array,
): Float32Array {
  const out: Float32Array = new Float32Array(asked.length);
  let lowest: number = Infinity;
  for (let v: number = 0; v < asked.length; ++v)
    if (asked[v]! > 0) lowest = Math.min(lowest, positions[3 * v + 1]!);
  if (lowest === Infinity) return out;

  // No ray comes below the lowest vertex by more than its reach.
  const floor: number = lowest - REACH - LIFT;
  const near: number[] = [];
  for (let i: number = 0; i < indices.length; i += 3)
    if (Math.max(
      positions[3 * indices[i]! + 1]!, positions[3 * indices[i + 1]! + 1]!, positions[3 * indices[i + 2]! + 1]!,
    ) >= floor) near.push(indices[i]!, indices[i + 1]!, indices[i + 2]!);
  const caster: IAutoMovieMeshRayCaster = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster({
    positions: Array.isArray(positions) ? positions : Array.from(positions),
    indices: near, normals: null, uvs: null, skin: null,
  });

  const origin: [number, number, number] = [0, 0, 0];
  const direction: [number, number, number] = [0, 0, 0];
  for (let v: number = 0; v < asked.length; ++v) {
    if (asked[v] === 0) continue;
    const [x, y, z]: number[] = [normals[3 * v]!, normals[3 * v + 1]!, normals[3 * v + 2]!];
    if (x === 0 && y === 0 && z === 0) continue;
    // Two directions across the normal. The first lies level unless the normal is upright.
    const level: number = Math.hypot(x!, z!);
    const [ax, az]: number[] = level > 1e-6 ? [z! / level, -x! / level] : [1, 0];
    const [bx, by, bz]: number[] = [y! * az!, z! * ax! - x! * az!, -y! * ax!];
    origin[0] = positions[3 * v]! + LIFT * x!;
    origin[1] = positions[3 * v + 1]! + LIFT * y!;
    origin[2] = positions[3 * v + 2]! + LIFT * z!;
    let lost: number = 0;
    for (const [a, b, up] of RAYS) {
      direction[0] = a * ax! + b * bx! + up * x!;
      direction[1] = b * by! + up * y!;
      direction[2] = a * az! + b * bz! + up * z!;
      const travel: number | null = caster.nearest(origin, direction, REACH);
      if (travel !== null) lost += 1 - Math.max(0, travel) / REACH;
    }
    const share: number = Math.min(1, (GAIN * lost) / RAYS.length);
    out[v] = asked[v] === 2 ? share / 2 : share;
  }
  return out;
}

/** ESTIMATE: distance from which near skin hides nothing, metres. It is the height of a nose over its cheek. */
const REACH: number = 0.016;

/** ESTIMATE: start of a ray over the skin, metres. It clears the bend between neighbouring vertices. */
const LIFT: number = 0.0003;

/** ESTIMATE: raises the share so that the foot of a fold is hidden as a whole. */
const GAIN: number = 2;

/** Rays of one vertex. */
const COUNT: number = 32;

/** Directions about an upright normal, spread evenly over the disc under the hemisphere. */
const RAYS: readonly (readonly [across: number, along: number, up: number])[] = Array.from(
  { length: COUNT },
  (_: unknown, i: number): readonly [number, number, number] => {
    const square: number = (i + 0.5) / COUNT;
    const turn: number = i * Math.PI * (3 - Math.sqrt(5));
    return [Math.sqrt(square) * Math.cos(turn), Math.sqrt(square) * Math.sin(turn), Math.sqrt(1 - square)];
  },
);
