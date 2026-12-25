import { proceduralHash } from "./proceduralHash";
import { hypotBinary64 } from "../binary64/binary64Operations";

export function proceduralCells(
  seed: number,
  layer: number,
  x: number,
  y: number,
  z: number,
): [number, number] {
  const i: number = Math.floor(x);
  const j: number = Math.floor(y);
  const k: number = Math.floor(z);
  let f1: number = Infinity;
  let f2: number = Infinity;
  for (let di: number = -1; di <= 1; ++di)
    for (let dj: number = -1; dj <= 1; ++dj)
      for (let dk: number = -1; dk <= 1; ++dk) {
        const h: [number, number, number] = proceduralHash(
          seed,
          layer,
          i + di,
          j + dj,
          k + dk,
        );
        const d: number = hypotBinary64(
          i + di + h[0] / 4294967296 - x,
          j + dj + h[1] / 4294967296 - y,
          k + dk + h[2] / 4294967296 - z,
        );
        if (d < f1) {
          f2 = f1;
          f1 = d;
        } else if (d < f2) f2 = d;
      }
  return [f1, f2];
}
