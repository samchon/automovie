import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieExportObservation,
} from "@automovie/interface";

/**
 * Keep the moments between which every omitted sample lies within `tolerance`
 * metres of the linear blend in time.
 *
 * Applies Ramer-Douglas-Peucker subdivision across all vertices simultaneously
 * at equal time, then measures the greatest normal deviation on each retained
 * span. Returns sorted zero-based indices into `moments`.
 *
 * @reference Ramer, "An iterative procedure for the polygonal approximation of plane
 * curves" (1972), https://doi.org/10.1016/S0146-664X(72)80017-0
 * @param moments Sampled surface moments in ascending time order.
 * @param tolerance Greatest vertex displacement in metres. Zero keeps every bend.
 */
export function simplifySurfaceMotion(
  moments: readonly IAutoMovieCompilerFilm.ISurfaceMoment[],
  tolerance: number,
): IAutoMovieCompilerFilm.ISurfaceMotion {
  const last: number = moments.length - 1;
  if (last <= 0)
    return { kept: moments.length === 1 ? [0] : [], evidence: [] };

  // For adaptive simplification (`tolerance > 0`), pre-index only vertex
  // triplets that actually move across `moments` so stationary vertices (zero
  // linear error on every gap) are skipped inside every RDP subdivision step.
  const movingPositions: Int32Array | null =
    tolerance > 0 && last >= 2 ? collectMovingOffsets("positions") : null;
  const movingNormals: Int32Array | null =
    tolerance > 0 && last >= 2 && moments[0]!.normals !== null
      ? collectMovingOffsets("normals")
      : null;

  const corners: number[] = tolerance === 0 ? bends() : [0, last];
  const kept: Set<number> = new Set(corners);
  const gaps: [number, number][] = corners
    .slice(1)
    .map((to: number, k: number): [number, number] => [corners[k]!, to]);
  let position: IWorst = { value: 0, moment: 0, entry: 0 };
  let normal: IWorst = { value: 0, moment: 0, entry: 0 };
  while (gaps.length) {
    const [from, to] = gaps.pop()!;
    const worst: IWorst = worstOf(from, to, "positions");
    if (worst.value > tolerance) {
      kept.add(worst.moment);
      gaps.push([from, worst.moment], [worst.moment, to]);
      continue;
    }
    if (worst.value > position.value) position = worst;
    // Positions alone split a gap, so the normals of one that stays are measured.
    const tilt: IWorst = worstOf(from, to, "normals");
    if (tilt.value > normal.value) normal = tilt;
  }
  const evidence: IAutoMovieExportObservation[] = [];
  if (position.value > 0 || normal.value > 0) {
    evidence.push(observe("position-m", position));
    if (moments[0]!.normals !== null)
      evidence.push(observe("normal-component", normal));
  }
  return {
    kept: [...kept].sort((a: number, b: number): number => a - b),
    evidence,
  };

  /** Collect byte/float offsets (`i = 0, 3, 6, ...`) of vertices that vary across `moments`. */
  function collectMovingOffsets(stream: "positions" | "normals"): Int32Array {
    const base: ArrayLike<number> | null = moments[0]![stream];
    if (base === null) return new Int32Array(0);
    const length: number = base.length;
    const moving: number[] = [];
    for (let i: number = 0; i < length; i += 3) {
      const x0: number = base[i]!;
      const y0: number = base[i + 1]!;
      const z0: number = base[i + 2]!;
      for (let m: number = 1; m <= last; ++m) {
        const cur: ArrayLike<number> | null = moments[m]![stream];
        if (cur === null) continue;
        if (cur[i] !== x0 || cur[i + 1] !== y0 || cur[i + 2] !== z0) {
          moving.push(i);
          break;
        }
      }
    }
    return Int32Array.from(moving);
  }

  /**
   * The samples at which a motion that keeps every exact sample bends: each one that
   * does not lie straight between the last bend and the sample after it.
   */
  function bends(): number[] {
    const found: number[] = [0];
    for (let to: number = 2; to <= last; ++to)
      if (measure(found.at(-1)!, to, to - 1, "positions", 0).value > 0)
        found.push(to - 1);
    return [...found, last];
  }

  /** Greatest difference across all interior moments of a gap. */
  function worstOf(
    from: number,
    to: number,
    stream: "positions" | "normals",
  ): IWorst {
    let worst: IWorst = { value: 0, moment: from, entry: 0 };
    for (let k: number = from + 1; k < to; ++k) {
      const one: IWorst = measure(from, to, k, stream);
      if (one.value > worst.value) worst = one;
    }
    return worst;
  }

  /** Euclidean distance for positions, greatest component delta for normals. */
  function measure(
    from: number,
    to: number,
    at: number,
    stream: "positions" | "normals",
    enough: number = Infinity,
  ): IWorst {
    const a: ArrayLike<number> | null = moments[from]![stream];
    const b: ArrayLike<number> | null = moments[to]![stream];
    const x: ArrayLike<number> | null = moments[at]![stream];
    const result: IWorst = { value: 0, moment: at, entry: 0 };
    if (a === null || b === null || x === null) return result;
    const start: number = moments[from]!.time;
    const u: number =
      (moments[at]!.time - start) / (moments[to]!.time - start);
    const oneMinusU: number = 1 - u;
    const offsets: Int32Array | null =
      stream === "positions" ? movingPositions : movingNormals;
    const isPos: boolean = stream === "positions";
    if (offsets !== null) {
      if (isPos) {
        let bestSq: number = 0;
        let overflowed: boolean = false;
        let bestIdx: number = 0;
        let bestDx: number = 0;
        let bestDy: number = 0;
        let bestDz: number = 0;
        for (let k: number = 0; k < offsets.length; ++k) {
          const i: number = offsets[k]!;
          const dx: number = x[i]! - oneMinusU * a[i]! - u * b[i]!;
          const dy: number = x[i + 1]! - oneMinusU * a[i + 1]! - u * b[i + 1]!;
          const dz: number = x[i + 2]! - oneMinusU * a[i + 2]! - u * b[i + 2]!;
          if (!overflowed) {
            const sq: number = dx * dx + dy * dy + dz * dz;
            if (sq < Infinity && (sq > 0 || (dx === 0 && dy === 0 && dz === 0))) {
              if (sq > bestSq) {
                bestSq = sq;
                bestIdx = i;
                bestDx = dx;
                bestDy = dy;
                bestDz = dz;
                if (enough < Infinity && sq > enough * enough) break;
              }
              continue;
            }
            overflowed = true;
            result.value =
              bestSq > 0
                ? AutoMovieGeometryMath.hypot(bestDx, bestDy, bestDz)
                : 0;
            result.entry = bestIdx / 3;
          }
          const value: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
          if (value > result.value) {
            result.value = value;
            result.entry = i / 3;
            if (value > enough) break;
          }
        }
        if (!overflowed && bestSq > 0) {
          result.value = AutoMovieGeometryMath.hypot(bestDx, bestDy, bestDz);
          result.entry = bestIdx / 3;
        }
      } else {
        for (let k: number = 0; k < offsets.length; ++k) {
          const i: number = offsets[k]!;
          const dx: number = Math.abs(x[i]! - oneMinusU * a[i]! - u * b[i]!);
          const dy: number = Math.abs(
            x[i + 1]! - oneMinusU * a[i + 1]! - u * b[i + 1]!,
          );
          const dz: number = Math.abs(
            x[i + 2]! - oneMinusU * a[i + 2]! - u * b[i + 2]!,
          );
          const value: number = Math.max(dx, dy, dz);
          if (value > result.value) {
            result.value = value;
            result.entry = i / 3;
            if (value > enough) break;
          }
        }
      }
      return result;
    }
    for (let i: number = 0; i < x.length; i += 3) {
      const dx: number = x[i]! - oneMinusU * a[i]! - u * b[i]!;
      const dy: number = x[i + 1]! - oneMinusU * a[i + 1]! - u * b[i + 1]!;
      const dz: number = x[i + 2]! - oneMinusU * a[i + 2]! - u * b[i + 2]!;
      const value: number = isPos
        ? AutoMovieGeometryMath.hypot(dx, dy, dz)
        : Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
      if (value > result.value) {
        result.value = value;
        result.entry = i / 3;
        if (value > enough) break;
      }
    }
    return result;
  }

  function observe(
    metric: "position-m" | "normal-component",
    worst: IWorst,
  ): IAutoMovieExportObservation {
    return {
      type: "measured",
      metric,
      maximum: worst.value,
      bound: null,
      witness: [
        "time",
        String(moments[worst.moment]!.time),
        "vertex",
        String(worst.entry),
      ],
    };
  }
}

/** Greatest difference with the moment index and vertex index that witness it. */
interface IWorst {
  value: number;
  moment: number;
  entry: number;
}
