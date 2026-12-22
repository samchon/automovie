import type { IHumanSkinUnwrap } from "./IHumanSkinUnwrap";

/**
 * Barycentric weights of one texel's centre in its triangle.
 *
 * A gutter texel lies outside its triangle and takes a negative weight, which
 * continues the triangle's plane.
 *
 * @param unwrap The image layout.
 * @param triangle The texel's triangle, with positive image area.
 * @param x Texel column.
 * @param y Texel row.
 * @param out Receives one weight per corner, summing to one.
 */
export function weighHumanSkinTexel(
  unwrap: IHumanSkinUnwrap,
  triangle: number,
  x: number,
  y: number,
  out: [number, number, number],
): void {
  const { size, indices, uvs }: IHumanSkinUnwrap = unwrap;
  const tri: number = 3 * triangle;
  const a: number = 2 * indices[tri]!;
  const b: number = 2 * indices[tri + 1]!;
  const c: number = 2 * indices[tri + 2]!;
  const u0: number = uvs[a]!;
  const v0: number = uvs[a + 1]!;
  const px: number = (x + 0.5) / size - u0;
  const py: number = (y + 0.5) / size - v0;
  const ux: number = uvs[b]! - u0;
  const uy: number = uvs[b + 1]! - v0;
  const vx: number = uvs[c]! - u0;
  const vy: number = uvs[c + 1]! - v0;
  const area: number = ux * vy - uy * vx;
  const w1: number = (px * vy - py * vx) / area;
  const w2: number = (ux * py - uy * px) / area;
  out[0] = 1 - w1 - w2;
  out[1] = w1;
  out[2] = w2;
}
