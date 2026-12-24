import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import { ring as readRing } from "../engineLoftChain/ring";
import { PROBES } from "./PROBES";
import type { Ring } from "./Ring";

const PROBES_PHASES: readonly number[] = Array.from(
  { length: PROBES },
  (_: unknown, i: number): number => (2 * Math.PI * i) / PROBES,
);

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
  rings?: Map<number, Ring>,
): IAutoMovieResult<number[], IAutoMovieGeometryError, null> {
  const probes: readonly number[] = PROBES_PHASES;
  // Every station uses this same finite phase grid. Release all relief
  // weights together at the end of this chain's subdivision.
  const phaseWeights: Map<number, number[]> | undefined =
    chain.reliefs?.length ? new Map<number, number[]>() : undefined;
  const tolSq: number = tolerance < 0 ? -1 : tolerance * tolerance;
  const marks: number[] = [
    from,
    ...chain.layers
      .map((l: IAutoMovieLoftChain.ILayer): number => l.y)
      .filter((y: number): boolean => y > from && y < to),
    to,
  ];
  const out: number[] = [from];
  const warnings: IAutoMovieGeometryError[] = [];
  function at(
    s: number,
  ): IAutoMovieResult<Ring, IAutoMovieGeometryError, null> {
    const ring: ReturnType<typeof readRing> = readRing(
      chain,
      s,
      probes,
      phaseWeights,
    );
    if (ring.warnings !== undefined) warnings.push(...ring.warnings);
    if (ring.success && rings !== undefined) rings.set(s, ring.value);
    return ring.success || warnings.length === 0 ? ring : { ...ring, warnings };
  }
  function split(
    a: number,
    b: number,
    level: number,
    ra: Ring,
    rb: Ring,
  ): IAutoMovieResult<null, IAutoMovieGeometryError> {
    if (level < depth) {
      const m: number = (a + b) / 2;
      const rm: IAutoMovieResult<Ring, IAutoMovieGeometryError, null> = at(m);
      if (!rm.success) return rm;
      const mid: Ring = rm.value;
      let exceeded: boolean = false;
      for (let i: number = 0; i < mid.length; ++i) {
        const p: [number, number, number] = mid[i]!;
        const dx: number = p[0] - (ra[i]![0] + rb[i]![0]) / 2;
        const dy: number = p[1] - (ra[i]![1] + rb[i]![1]) / 2;
        const dz: number = p[2] - (ra[i]![2] + rb[i]![2]) / 2;
        if (dx * dx + dy * dy + dz * dz > tolSq) {
          exceeded = true;
          break;
        }
      }
      if (exceeded) {
        const left: IAutoMovieResult<null, IAutoMovieGeometryError> = split(
          a,
          m,
          level + 1,
          ra,
          mid,
        );
        return left.success ? split(m, b, level + 1, mid, rb) : left;
      }
    }
    out.push(b);
    return { success: true, value: null };
  }
  let last: IAutoMovieResult<Ring, IAutoMovieGeometryError, null> = at(
    marks[0]!,
  );
  if (!last.success) return last;
  for (let i: number = 1; i < marks.length; i++) {
    const next: IAutoMovieResult<Ring, IAutoMovieGeometryError, null> = at(
      marks[i]!,
    );
    if (!next.success) return next;
    const interval: IAutoMovieResult<null, IAutoMovieGeometryError> = split(
      marks[i - 1]!,
      marks[i]!,
      0,
      last.value,
      next.value,
    );
    if (!interval.success) return interval;
    last = next;
  }
  return {
    success: true,
    value: out,
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}
