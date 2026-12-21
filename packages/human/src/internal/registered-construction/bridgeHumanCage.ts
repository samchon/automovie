import { AutoMovieGeometrySweep } from "@automovie/geometry";

import type { IHumanCage } from "./IHumanCage";
import type { IHumanCageVertex } from "./IHumanCageVertex";
import { alignHumanCageRim } from "./alignHumanCageRim";
import { blendHumanCageVertex } from "./blendHumanCageVertex";

export function bridgeHumanCage(
  cage: IHumanCage,
  from: number[],
  to: number[],
  aligned: boolean = false,
  spans?: IHumanCage["spans"],
): void {
  const end: number[] = aligned ? to : alignHumanCageRim(cage, from, to);
  if (from.length === end.length) {
    for (let i = 0; i < from.length; ++i) {
      const j: number = (i + 1) % from.length;
      cage.faces.push([from[i]!, end[i]!, end[j]!, from[j]!]);
    }
    return;
  }
  function read(loop: number[], s: number): IHumanCageVertex {
    const t: number = s * loop.length;
    const i: number = Math.floor(t);
    return blendHumanCageVertex(cage.vertices[loop[i % loop.length]!]!,
      cage.vertices[loop[(i + 1) % loop.length]!]!, t - i);
  }
  // A single transition band introduces only half-row vertices.
  const row: Map<number, number> = new Map();
  for (const quad of AutoMovieGeometrySweep.layoutSurfaceTransition(from.length, end.length, 1))
    cage.faces.push(quad.map(({ s, t }) => {
      if (t === 0 || t === 1) {
        const loop: number[] = t === 0 ? from : end;
        return loop[Math.round(s * loop.length) % loop.length]!;
      }
      const key: number = s === 1 ? 0 : s;
      if (!row.has(key)) {
        const id = cage.vertices.push(blendHumanCageVertex(read(from, key), read(end, key), t)) - 1;
        row.set(key, id);
        if (spans) {
          const weights: [number, number][] = [];
          for (const [loop, share] of [[from, 1 - t], [end, t]] as const) {
            const x = key * loop.length;
            const i = Math.floor(x);
            const f = x - i;
            weights.push([loop[i]!, share * (1 - f)], [loop[(i + 1) % loop.length]!, share * f]);
          }
          spans.set(id, weights);
        }
      }
      return row.get(key)!;
    }));
}
