import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import { smoothHumanRelief } from "../skin-relief/smoothHumanRelief";

/**
 * Bake the gloss of the nails into an image that multiplies the skin's roughness.
 *
 * Bare skin is one. A nail's share of a texel is interpolated over its triangle
 * and turned into cover by the smoothstep from 0.24 to 0.88 of HumanGenProc's
 * `body.wgsl` (SamG-Coder/HumanGenProc@63a1591eea, MIT). Only green, the
 * roughness, is below one. Bytes are linear.
 *
 * @param unwrap The image layout.
 * @param owners Triangle per texel.
 * @param nail Share of nail per prepared vertex, 0 to 1.
 * @param ratio Roughness of a nail over that of the skin, 0 to 1.
 * @returns RGB bytes in row order.
 */
export function bakeHumanNailGloss(
  unwrap: Pick<IHumanSkinUnwrap, "indices" | "size" | "sources" | "uvs">,
  owners: Int32Array,
  nail: Float32Array,
  ratio: number,
): Uint8Array {
  const { size, sources, indices, uvs }: typeof unwrap = unwrap;
  const pixels: Uint8Array = new Uint8Array(3 * owners.length).fill(255);
  for (let i: number = 0; i < owners.length; ++i) {
    const t: number = owners[i]!;
    if (t < 0) continue;
    const a: number = indices[3 * t]!;
    const b: number = indices[3 * t + 1]!;
    const c: number = indices[3 * t + 2]!;
    const na: number = nail[sources[a]!]!;
    const nb: number = nail[sources[b]!]!;
    const nc: number = nail[sources[c]!]!;
    if (na === 0 && nb === 0 && nc === 0) continue;
    const u0: number = uvs[2 * a]!;
    const v0: number = uvs[2 * a + 1]!;
    const ux: number = uvs[2 * b]! - u0;
    const uy: number = uvs[2 * b + 1]! - v0;
    const vx: number = uvs[2 * c]! - u0;
    const vy: number = uvs[2 * c + 1]! - v0;
    const area: number = ux * vy - uy * vx;
    const px: number = (i % size + 0.5) / size - u0;
    const py: number = (Math.floor(i / size) + 0.5) / size - v0;
    const w1: number = (px * vy - py * vx) / area;
    const w2: number = (ux * py - uy * px) / area;
    // The smoothstep clamps a texel of the gutter, outside the triangle.
    const cover: number =
      smoothHumanRelief(0.24, 0.88, (1 - w1 - w2) * na + w1 * nb + w2 * nc);
    pixels[3 * i + 1] = Math.round(255 * (1 + cover * (ratio - 1)));
  }
  return pixels;
}
