import type { IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieEngineLoftChain } from "../../../geometry/AutoMovieEngineLoftChain";

import { PROBES } from "./PROBES";

/**
 * Insert stations until neighbouring sections agree within a tolerance.
 *
 * Subdivision stops at `depth`.
 */
export function bisect(
  chain: IAutoMovieLoftChain,
  from: number,
  to: number,
  tolerance: number,
  depth: number = 8,
): number[] {
  const probes: number[] = Array.from(
    { length: PROBES },
    (_: unknown, i: number): number => (2 * Math.PI * i) / PROBES,
  );
  const marks: number[] = [
    from,
    ...chain.layers
      .map((l: IAutoMovieLoftChain.ILayer): number => l.y)
      .filter((y: number): boolean => y > from && y < to),
    to,
  ];
  const out: number[] = [from];
  function at(s: number): Ring {
    return AutoMovieEngineLoftChain.ring(chain, s, probes);
  }
  function split(
    a: number,
    b: number,
    level: number,
    ra: Ring,
    rb: Ring,
  ): void {
    if (level < depth) {
      const m: number = (a + b) / 2;
      const rm: Ring = at(m);
      let error: number = 0;
      rm.forEach((p: [number, number, number], i: number): void => {
        error = Math.max(
          error,
          Math.hypot(
            p[0] - (ra[i]![0] + rb[i]![0]) / 2,
            p[1] - (ra[i]![1] + rb[i]![1]) / 2,
            p[2] - (ra[i]![2] + rb[i]![2]) / 2,
          ),
        );
      });
      if (error > tolerance) {
        split(a, m, level + 1, ra, rm);
        split(m, b, level + 1, rm, rb);
        return;
      }
    }
    out.push(b);
  }
  let last: Ring = at(marks[0]!);
  for (let i: number = 1; i < marks.length; i++) {
    const next: Ring = at(marks[i]!);
    split(marks[i - 1]!, marks[i]!, 0, last, next);
    last = next;
  }
  return out;
}

/** A section's points at the probe phases, in millimetres. */
type Ring = [number, number, number][];
