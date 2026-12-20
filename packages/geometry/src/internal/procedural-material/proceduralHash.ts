import { pcg3d } from "./pcg3d";

export function proceduralHash(
  seed: number,
  salt: number,
  i: number,
  j: number,
  k: number,
): [number, number, number] {
  const key: [number, number, number] = pcg3d(seed, salt, 0x9e3779b9);
  return pcg3d((i ^ key[0]) >>> 0, (j ^ key[1]) >>> 0, (k ^ key[2]) >>> 0);
}
