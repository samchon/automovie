import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_BROW_STRIP } from "./HUMAN_BROW_STRIP";
import type { IHumanBrowSupport } from "./IHumanBrowSupport";
import type { IHumanBrowSurface } from "./IHumanBrowSurface";

/**
 * Project laid out strips from the front onto the foremost skin.
 *
 * Ported from `bind_surface` in CharBaby's blender/brow_attachment.py at
 * 047e164d (MIT, Copyright (c) 2026 charbaby contributors). Its front is -Y
 * and this package's is +X. Each strip floats 0.10 to 0.38 mm over the skin
 * along the supporting triangle's normal, farther toward the hair tips and on
 * the upper strips.
 *
 * @param surface Rest skin.
 * @param layout Sideways distance and height of each vertex.
 * @param sign Side of the midline, 1 for the wearer's right.
 * @param front Depth of the eye's centre, metres.
 * @throws {Error} If the skin does not back every vertex, or folds away
 *   between two neighbouring columns.
 */
export function bindHumanBrowStrips(
  surface: Pick<IHumanBrowSurface, "indices" | "positions">,
  layout: Float64Array,
  sign: number,
  front: number,
): IHumanBrowSupport {
  const { positions, indices }: typeof surface = surface;
  const { layers, rows, columns }: typeof HUMAN_BROW_STRIP = HUMAN_BROW_STRIP;
  const count: number = layout.length / 2;
  const low: [number, number] = [Infinity, Infinity];
  const high: [number, number] = [-Infinity, -Infinity];
  for (let i: number = 0; i < layout.length; ++i) {
    low[i % 2] = Math.min(low[i % 2]!, layout[i]!);
    high[i % 2] = Math.max(high[i % 2]!, layout[i]!);
  }
  const width: number = high[0] - low[0];
  // Detect overflow from subtracting brow layout bounds.
  if (width <= 0 || width === Infinity)
    throw new Error("A brow needs a finite width.");

  /** Whether a skin vertex is near enough to carry the brow. */
  function near(vertex: number): boolean {
    const lateral: number = sign * positions[3 * vertex + 2]!;
    const height: number = positions[3 * vertex + 1]!;
    return (
      lateral > low[0] - 0.4 * width && lateral < high[0] + 0.4 * width &&
      height > low[1] - 0.4 * width && height < high[1] + 0.4 * width &&
      Math.abs(positions[3 * vertex]! - front) < 1.15 * width
    );
  }
  const local: number[] = [];
  for (let offset: number = 0; offset < indices.length; offset += 3)
    if (near(indices[offset]!) && near(indices[offset + 1]!) && near(indices[offset + 2]!))
      local.push(offset);

  const corners: Uint32Array = new Uint32Array(3 * count);
  const weights: Float64Array = new Float64Array(3 * count);
  const offsets: Float64Array = new Float64Array(3 * count);
  const depths: Float64Array = new Float64Array(count).fill(-Infinity);
  for (let point: number = 0; point < count; ++point) {
    const z: number = sign * layout[2 * point]!;
    const y: number = layout[2 * point + 1]!;
    for (const offset of local) {
      const a: number = 3 * indices[offset]!;
      const b: number = 3 * indices[offset + 1]!;
      const c: number = 3 * indices[offset + 2]!;
      const uz: number = positions[b + 2]! - positions[a + 2]!;
      const uy: number = positions[b + 1]! - positions[a + 1]!;
      const vz: number = positions[c + 2]! - positions[a + 2]!;
      const vy: number = positions[c + 1]! - positions[a + 1]!;
      const pz: number = z - positions[a + 2]!;
      const py: number = y - positions[a + 1]!;
      const determinant: number = uz * vy - uy * vz;
      if (Math.abs(determinant) <= 1e-14) continue;
      const r: number = (pz * vy - py * vz) / determinant;
      const s: number = (py * uz - pz * uy) / determinant;
      if (Math.min(1 - r - s, r, s) < -1e-7) continue;
      const depth: number =
        (1 - r - s) * positions[a]! + r * positions[b]! + s * positions[c]!;
      if (depth <= depths[point]!) continue;
      depths[point] = depth;
      const kept: AutoMovieVector3Tuple =
        [Math.max(0, 1 - r - s), Math.max(0, r), Math.max(0, s)];
      const total: number = kept[0] + kept[1] + kept[2];
      corners.set([a / 3, b / 3, c / 3], 3 * point);
      weights.set(Vector.scale(kept, 1 / total), 3 * point);
    }
    if (depths[point] === -Infinity)
      throw new Error("A brow has no skin behind part of its width.");

    const [a, b, c]: AutoMovieVector3Tuple[] = [0, 1, 2].map(
      (k: number): AutoMovieVector3Tuple => {
        const at: number = 3 * corners[3 * point + k]!;
        return [positions[at]!, positions[at + 1]!, positions[at + 2]!];
      },
    );
    const normal: AutoMovieVector3Tuple | null = Vector.unit(
      Vector.cross(Vector.sub(b!, a!), Vector.sub(c!, a!)),
    );
    if (normal === null) throw new Error("A brow lies on a collapsed triangle.");
    const along: number = (Math.floor(point / columns) % rows) / (rows - 1);
    const level: number = Math.floor(point / (rows * columns)) / (layers - 1);
    const lift: number = 0.0001 + 0.00012 * along + 0.00016 * level;
    offsets.set(Vector.scale(normal, normal[0] < 0 ? -lift : lift), 3 * point);
  }
  for (let point: number = 0; point < count; ++point)
    if (
      point % columns !== 0 &&
      Math.abs(depths[point]! - depths[point - 1]!) > 0.38 * width
    )
      throw new Error("The skin under a brow folds away between two columns.");
  return { corners, weights, offsets };
}
