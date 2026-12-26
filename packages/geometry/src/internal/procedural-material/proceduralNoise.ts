import { fadeGradientNoise } from "../gradient-noise/fadeGradientNoise";
import { lerp } from "./lerp";
import { pcg3d } from "./pcg3d";

/**
 * Evaluate 3D improved Perlin gradient noise on the integer lattice with
 * PCG3D-hashed gradient indices and quintic fade.
 *
 * @reference Perlin (2002), "Improving Noise", ACM Trans. Graph. 21(3):681-682
 */
export function proceduralNoise(
  seed: number,
  salt: number,
  x: number,
  y: number,
  z: number,
): number {
  const i: number = Math.floor(x);
  const j: number = Math.floor(y);
  const k: number = Math.floor(z);
  const u: number = x - i;
  const v: number = y - j;
  const w: number = z - k;

  // One corner's gradient dotted with the offset from it (Perlin 2002, `grad`);
  // the key is hashed once for the eight corners.
  const key: [number, number, number] = pcg3d(seed, salt, 0x9e3779b9);
  function corner(di: number, dj: number, dk: number): number {
    const h: number =
      pcg3d(
        ((i + di) ^ key[0]) >>> 0,
        ((j + dj) ^ key[1]) >>> 0,
        ((k + dk) ^ key[2]) >>> 0,
      )[0] & 15;
    const px: number = u - di;
    const py: number = v - dj;
    const pz: number = w - dk;
    const a: number = h < 8 ? px : py;
    const b: number = h < 4 ? py : h === 12 || h === 14 ? px : pz;
    return ((h & 1) === 0 ? a : -a) + ((h & 2) === 0 ? b : -b);
  }
  const fu: number = fadeGradientNoise(u);
  const fv: number = fadeGradientNoise(v);
  const fw: number = fadeGradientNoise(w);
  const x00: number = lerp(corner(0, 0, 0), corner(1, 0, 0), fu);
  const x10: number = lerp(corner(0, 1, 0), corner(1, 1, 0), fu);
  const x01: number = lerp(corner(0, 0, 1), corner(1, 0, 1), fu);
  const x11: number = lerp(corner(0, 1, 1), corner(1, 1, 1), fu);
  const value: number = lerp(lerp(x00, x10, fv), lerp(x01, x11, fv), fw);
  return Math.max(-1, Math.min(1, value));
}
