import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieExportObservation } from "@automovie/interface";

import type { ISurfaceMoment } from "./ISurfaceMoment";
import type { ISurfaceMotion } from "./ISurfaceMotion";

/**
 * Keep the samples between which every other sample lies near a straight line. The first
 * and the last sample are kept. A gap that leaves a vertex farther than the tolerance is
 * split at its worst sample until none does.
 *
 * This is the subdivision of Ramer and of Douglas and Peucker, applied to all vertices at
 * once and measured at equal time, because the reader blends two shapes by time.
 *
 * @reference Ramer, "An iterative procedure for the polygonal approximation of plane
 * curves" (1972), https://doi.org/10.1016/S0146-664X(72)80017-0
 * @param tolerance Greatest distance of a vertex in metres. Zero keeps all but exact
 *   samples.
 */
export function simplifySurfaceMotion(
  moments: readonly ISurfaceMoment[],
  tolerance: number,
): ISurfaceMotion {
  const last: number = moments.length - 1;
  const kept: Set<number> = new Set([0, last]);
  const gaps: [number, number][] = [[0, last]];
  let position: IWorst = { value: 0, moment: 0, entry: 0 };
  let normal: IWorst = { value: 0, moment: 0, entry: 0 };
  while (gaps.length) {
    const [from, to] = gaps.pop()!;
    let worst: IWorst = { value: 0, moment: from, entry: 0 };
    let tilt: IWorst = { value: 0, moment: from, entry: 0 };
    for (let k: number = from + 1; k < to; ++k) {
      const distance: IWorst = measure(from, to, k, "positions");
      if (distance.value > worst.value) worst = distance;
      const difference: IWorst = measure(from, to, k, "normals");
      if (difference.value > tilt.value) tilt = difference;
    }
    if (worst.value > tolerance) {
      kept.add(worst.moment);
      gaps.push([from, worst.moment], [worst.moment, to]);
      continue;
    }
    if (worst.value > position.value) position = worst;
    if (tilt.value > normal.value) normal = tilt;
  }
  const evidence: IAutoMovieExportObservation[] = [];
  if (position.value > 0 || normal.value > 0) {
    evidence.push(observe("position-m", position));
    if (moments[0]!.mesh.normals)
      evidence.push(observe("normal-component", normal));
  }
  return {
    kept: [...kept]
      .sort((a: number, b: number): number => a - b)
      .map((index: number): ISurfaceMoment => moments[index]!),
    evidence,
  };

  /** A distance for positions, the greatest component for normals. */
  function measure(
    from: number,
    to: number,
    at: number,
    stream: "positions" | "normals",
  ): IWorst {
    const a: ArrayLike<number> | null = moments[from]!.mesh[stream];
    const b: ArrayLike<number> | null = moments[to]!.mesh[stream];
    const x: ArrayLike<number> | null = moments[at]!.mesh[stream];
    const result: IWorst = { value: 0, moment: at, entry: 0 };
    if (!a || !b || !x) return result;
    const start: number = moments[from]!.time;
    const u: number =
      (moments[at]!.time - start) / (moments[to]!.time - start);
    for (let i: number = 0; i < x.length; i += 3) {
      const dx: number = x[i]! - (1 - u) * a[i]! - u * b[i]!;
      const dy: number = x[i + 1]! - (1 - u) * a[i + 1]! - u * b[i + 1]!;
      const dz: number = x[i + 2]! - (1 - u) * a[i + 2]! - u * b[i + 2]!;
      const value: number =
        stream === "positions"
          ? AutoMovieGeometryMath.hypot(dx, dy, dz)
          : Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
      if (!Number.isFinite(value)) {
        result.value = Number.POSITIVE_INFINITY;
        result.entry = i / 3;
        return result;
      }
      if (value > result.value) {
        result.value = value;
        result.entry = i / 3;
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

/** The greatest difference with the sample and the vertex that show it. */
interface IWorst {
  value: number;
  moment: number;
  entry: number;
}
