import { pcg3d } from "./pcg3d";

/** Separate material streams with floor(2^32 / phi), as in the shader. */
export function proceduralKey(
  seed: number,
  layer: number,
): [number, number, number] {
  return pcg3d(seed, layer, 0x9e3779b9);
}
