import type { IHumanCage } from "./IHumanCage";

// Match two ordered cycles without moving a single control. Evaluate
// cyclic offsets in both directions, preserving adjacency through a mirror.
// Blender 93044e114a5b bmesh/operators/bmo_bridge.cc:395-444 uses the
// resulting consecutive pairs to build each bridge face.
export function alignHumanCageRim(cage: IHumanCage, from: number[], to: number[]): number[] {
  let score: number = Infinity;
  let start: number = 0;
  let step: number = 1;
  for (const sign of [1, -1])
    for (let i = 0; i < to.length; ++i) {
      let sum: number = 0;
      for (let j = 0; j < from.length; ++j) {
        const offset: number = Math.round(j * to.length / from.length);
        const a = cage.vertices[from[j]!]!.point;
        const b = cage.vertices[to[(to.length + i + sign * offset) % to.length]!]!.point;
        sum += (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
        if (sum >= score) break;
      }
      if (sum < score) {
        score = sum;
        start = i;
        step = sign;
      }
    }
  return to.map((_, i) => to[(to.length + start + step * i) % to.length]!);
}
