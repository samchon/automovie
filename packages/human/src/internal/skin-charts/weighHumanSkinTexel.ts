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
  const a: number = 2 * indices[3 * triangle]!;
  const b: number = 2 * indices[3 * triangle + 1]!;
  const c: number = 2 * indices[3 * triangle + 2]!;
  const px: number = (x + 0.5) / size - uvs[a]!;
  const py: number = (y + 0.5) / size - uvs[a + 1]!;
  const ux: number = uvs[b]! - uvs[a]!;
  const uy: number = uvs[b + 1]! - uvs[a + 1]!;
  const vx: number = uvs[c]! - uvs[a]!;
  const vy: number = uvs[c + 1]! - uvs[a + 1]!;
  const area: number = ux * vy - uy * vx;
  out[1] = (px * vy - py * vx) / area;
  out[2] = (ux * py - uy * px) / area;
  out[0] = 1 - out[1] - out[2];
}
