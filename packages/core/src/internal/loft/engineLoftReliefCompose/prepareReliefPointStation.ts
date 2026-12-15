import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftRelief,
  IAutoMovieResult,
} from "@automovie/interface";

import { along } from "../engineLoftRelief/along";
import { basis } from "../engineLoftRelief/basis";
import { jet } from "../engineLoftRelief/jet";
import { width } from "../engineLoftRelief/width";
import { wrap } from "../engineLoftRelief/wrap";
import { admitPole } from "./admitPole";

/**
 * Prepare a station-scoped relief displacement applicator for point evaluation.
 *
 * Pre-filters reliefs to those whose station window `(start, end)` strictly
 * contains `s` (even shifted reliefs evaluate to zero outside `(start, end)`
 * because their shift net vanishes there) and precomputes each unshifted
 * relief's cubic B-spline station basis once per station. Returns `null` when
 * no relief can displace at `s`, preserving bit-identical results with `point`.
 */
export function prepareReliefPointStation(
  reliefs: readonly IAutoMovieLoftRelief[],
  s: number,
  collapsed: boolean = false,
):
  | ((
      p: AutoMovieVector3Tuple,
      t: number,
    ) => IAutoMovieResult<null, IAutoMovieGeometryError>)
  | null {
  if (reliefs.length === 0) return null;
  const active: (IPreparedPointRelief | IAutoMovieLoftRelief)[] = [];
  for (let i: number = 0; i < reliefs.length; ++i) {
    const relief: IAutoMovieLoftRelief = reliefs[i]!;
    const s0: number = relief.stations.start;
    const s1: number = relief.stations.end;
    if (s <= s0 || s >= s1) continue;
    if (relief.shift !== undefined) {
      active.push(relief);
      continue;
    }
    const span: number = width(relief);
    const stationSpan: number = s1 - s0;
    const [iu, wu, du] = basis(
      ((s - s0) / stationSpan) * (relief.rows - 3),
      relief.rows,
    );
    active.push({
      relief,
      span,
      stationSpan,
      iu,
      wu,
      du,
    });
  }
  if (active.length === 0) return null;

  return function applyPreparedReliefPoint(
    p: AutoMovieVector3Tuple,
    t: number,
  ): IAutoMovieResult<null, IAutoMovieGeometryError> {
    let dx: number = p[0];
    let dy: number = p[1];
    let dz: number = p[2];
    let moved: boolean = false;
    for (let i: number = 0; i < active.length; ++i) {
      const entry: IPreparedPointRelief | IAutoMovieLoftRelief = active[i]!;
      let relief: IAutoMovieLoftRelief;
      let d: number;
      let ds: number = 0;
      let dt: number = 0;
      if ("relief" in entry) {
        relief = entry.relief;
        const offset: number = wrap(t - relief.phases.start);
        if (offset >= entry.span) continue;
        const [iv, wv, dv] = basis(
          (offset / entry.span) * (relief.columns - 3),
          relief.columns,
        );
        const heights: readonly number[] = relief.heights;
        const columns: number = relief.columns;
        const iu: number = entry.iu;
        const wu: readonly number[] = entry.wu;
        d = 0;
        if (collapsed) {
          const du: readonly number[] = entry.du;
          for (let a: number = 0; a < 4; ++a) {
            const rowOffset: number = (iu + a) * columns + iv;
            const wua: number = wu[a]!;
            const dua: number = du[a]!;
            for (let b: number = 0; b < 4; ++b) {
              const h: number = heights[rowOffset + b]!;
              d += wua * wv[b]! * h;
              ds += dua * wv[b]! * h;
              dt += wua * dv[b]! * h;
            }
          }
          ds = (ds * (relief.rows - 3)) / entry.stationSpan;
          dt = (dt * (relief.columns - 3)) / entry.span;
        } else {
          for (let a: number = 0; a < 4; ++a) {
            const rowOffset: number = (iu + a) * columns + iv;
            const wua: number = wu[a]!;
            for (let b: number = 0; b < 4; ++b)
              d += wua * wv[b]! * heights[rowOffset + b]!;
          }
        }
      } else {
        relief = entry;
        const j: number[] = jet(relief, s, t);
        d = j[0]!;
        ds = j[1]!;
        dt = j[2]!;
      }
      if (collapsed) {
        const pole: ReturnType<typeof admitPole> = admitPole(
          [d, ds, dt],
          true,
        );
        if (!pole.success) return pole;
      }
      if (d === 0) continue;
      const e: ReturnType<typeof along> = along(relief, s, t);
      if (!e.success) return e;
      dx += d * e.value[0];
      dy += d * e.value[1];
      dz += d * e.value[2];
      moved = true;
    }
    if (moved) {
      p[0] = dx;
      p[1] = dy;
      p[2] = dz;
    }
    return { success: true, value: null };
  };
}

interface IPreparedPointRelief {
  readonly relief: IAutoMovieLoftRelief;
  readonly span: number;
  readonly stationSpan: number;
  readonly iu: number;
  readonly wu: readonly number[];
  readonly du: readonly number[];
}
