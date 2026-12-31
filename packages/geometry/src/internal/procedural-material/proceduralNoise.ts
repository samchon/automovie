import { fadeGradientNoise } from "../gradient-noise/fadeGradientNoise";
import type { ProceduralSeed } from "./ProceduralSeed";
import { lerp } from "./lerp";
import { permutePcg3d } from "./permutePcg3d";
import { proceduralKey } from "./proceduralKey";

/**
 * Evaluate 3D improved Perlin gradient noise on the integer lattice with
 * PCG3D-hashed gradient indices and quintic fade.
 *
 * @reference Perlin (2002), "Improving Noise", ACM Trans. Graph. 21(3):681-682
 */
export function proceduralNoise(
  seed: ProceduralSeed,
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

  if (u === 0 && v === 0 && w === 0) return 0;
  const [kx, ky, kz]: readonly [number, number, number] =
    typeof seed === "number" ? proceduralKey(seed, salt) : seed(salt);
  // Perlin's gradient dotted with the offset from this corner.
  function corner(di: number, dj: number, dk: number): number {
    const h: number =
      permutePcg3d((i + di) ^ kx, (j + dj) ^ ky, (k + dk) ^ kz) & 15;
    const px: number = u - di;
    const py: number = v - dj;
    const pz: number = w - dk;
    const g1: number = h < 8 ? px : py;
    const g2: number = h < 4 ? py : h === 12 || h === 14 ? px : pz;
    return ((h & 1) === 0 ? g1 : -g1) + ((h & 2) === 0 ? g2 : -g2);
  }
  const fu: number = u === 0 ? 0 : fadeGradientNoise(u);
  const fv: number = v === 0 ? 0 : fadeGradientNoise(v);
  function row(dj: number, dk: number): number {
    const left: number = corner(0, dj, dk);
    return u === 0 ? left : lerp(left, corner(1, dj, dk), fu);
  }
  function plane(dk: number): number {
    const near: number = row(0, dk);
    return v === 0 ? near : lerp(near, row(1, dk), fv);
  }
  const lower: number = plane(0);
  const value: number =
    w === 0 ? lower : lerp(lower, plane(1), fadeGradientNoise(w));
  return Math.max(-1, Math.min(1, value));
}
