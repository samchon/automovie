import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { meshOf } from "../mesh-building/meshOf";
import { drawingBudget } from "./drawingBudget";

/**
 * Join corresponding samples of convex sections ordered about the direction of travel.
 * An arc reaching zero radius has just one vertex. Its incident strip becomes a fan.
 */
export function drawingRings(width: number) {
  const positions: number[] = [];
  const indices: number[] = [];
  let previous: number[] = [];
  let rows: number = 0;

  function cap(ring: readonly number[], reverse: boolean): void {
    const first: number = ring[0]!;
    for (let i = 1; i + 1 < width; ++i) {
      const a: number = ring[i]!;
      const b: number = ring[i + 1]!;
      if (first === a || a === b || b === first) continue;
      if (reverse) indices.push(first, b, a);
      else indices.push(first, a, b);
    }
  }

  return {
    add(sample: (i: number) => IAutoMovieVector3): void {
      drawingBudget(++rows * width);
      const ring: number[] = [];
      for (let i = 0; i < width; ++i) {
        const { x, y, z } = sample(i);
        const n: number = positions.length;
        if (i && positions[n - 3] === x && positions[n - 2] === y && positions[n - 1] === z)
          ring.push(n / 3 - 1);
        else {
          ring.push(n / 3);
          positions.push(x, y, z);
        }
      }
      if (!previous.length) cap(ring, true);
      else {
        for (let i = 0; i < width; ++i) {
          const next: number = (i + 1) % width;
          const a: number = previous[i]!;
          const b: number = previous[next]!;
          const c: number = ring[next]!;
          const d: number = ring[i]!;
          if (a !== b) indices.push(a, b, c);
          if (c !== d) indices.push(a, c, d);
        }
      }
      previous = ring;
    },
    close(): IAutoMovieMesh {
      cap(previous, false);
      return meshOf(positions, indices);
    },
  };
}
