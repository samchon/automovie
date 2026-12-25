import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { along } from "../engineLoftRelief/along";
import { basis } from "../engineLoftRelief/basis";
import { jet } from "../engineLoftRelief/jet";
import { width } from "../engineLoftRelief/width";
import { admitPole } from "./admitPole";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

/**
 * Prepare a station-scoped relief displacement applicator for point evaluation.
 *
 * Pre-filters reliefs to those whose station window `(start, end)` strictly
 * contains `s` (even shifted reliefs evaluate to zero outside `(start, end)`
 * because their shift net vanishes there) and precomputes each unshifted
 * relief's cubic B-spline station basis, phase centre, and optional bearing
 * cross product once per station. Returns `null` when no relief can displace
 * at `s`, preserving bit-identical results with `point`.
 */
export function prepareReliefPointStation(
  reliefs: readonly IAutoMovieLoftRelief[],
  s: number,
  collapsed: boolean = false,
  phaseWeights?: Map<number, number[]>,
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
    const stations: IAutoMovieLoftRelief["stations"] = relief.stations;
    const s0: number = stations.start;
    const s1: number = stations.end;
    if (s <= s0 || s >= s1) continue;
    if (relief.shift !== undefined) {
      active.push(relief);
      continue;
    }
    const phaseStart: number = relief.phases.start;
    const span: number = width(relief);
    const phaseCenter: number = phaseStart + span / 2;
    const stationSpan: number = s1 - s0;
    const [iu, wu, du] = basis(
      ((s - s0) / stationSpan) * (relief.rows - 3),
      relief.rows,
      collapsed,
    );
    let bearingCross: AutoMovieVector3Tuple | undefined;
    const declared: IAutoMovieLoftRelief.IBearing | undefined = relief.bearing;
    if (declared !== undefined && relief.turn !== undefined) {
      const size: number = relief.rows * relief.columns;
      if (
        declared.turn.length === size &&
        (declared.tilt === undefined || declared.tilt.length === size)
      ) {
        const a: AutoMovieVector3Tuple = relief.axis;
        const b: AutoMovieVector3Tuple = relief.turn;
        bearingCross = [
          a[1] * b[2] - a[2] * b[1],
          a[2] * b[0] - a[0] * b[2],
          a[0] * b[1] - a[1] * b[0],
        ];
      }
    }
    active.push({
      relief,
      phaseStart,
      span,
      phaseCenter,
      stationSpan,
      iu,
      wu,
      du,
      bearingCross,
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
      let preparedEntry: IPreparedPointRelief | null = null;
      let ivPrepared: number = 0;
      let wvPrepared: readonly number[] | null = null;
      if ("relief" in entry) {
        preparedEntry = entry;
        relief = entry.relief;
        const offset: number = positiveModulo(
          t - entry.phaseStart,
          2 * Math.PI,
        );
        if (offset >= entry.span) continue;
        const [iv, wv, dv] = basis(
          (offset / entry.span) * (relief.columns - 3),
          relief.columns,
          collapsed,
          phaseWeights,
        );
        ivPrepared = iv;
        wvPrepared = wv;
        const heights: readonly number[] = relief.heights;
        const columns: number = relief.columns;
        const iu: number = entry.iu;
        const wu: readonly number[] = entry.wu;
        d = 0;
        if (collapsed) {
          const du: readonly number[] = entry.du!;
          for (let a: number = 0; a < 4; ++a) {
            const rowOffset: number = (iu + a) * columns + iv;
            const wua: number = wu[a]!;
            const dua: number = du[a]!;
            for (let b: number = 0; b < 4; ++b) {
              const h: number = heights[rowOffset + b]!;
              d += wua * wv[b]! * h;
              ds += dua * wv[b]! * h;
              dt += wua * dv![b]! * h;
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
        const pole: ReturnType<typeof admitPole> = admitPole([d, ds, dt], true);
        if (!pole.success) return pole;
      }
      if (d === 0) continue;
      let dir: AutoMovieVector3Tuple;
      if (preparedEntry !== null && relief.bearing === undefined) {
        const a: AutoMovieVector3Tuple = relief.axis;
        if (relief.turn === undefined) {
          dir = a;
        } else {
          const b: AutoMovieVector3Tuple = relief.turn;
          const x: number = t - preparedEntry.phaseCenter;
          const c: number = cosBinary64(x);
          const sn: number = sinBinary64(x);
          dir = [
            c * a[0] + sn * b[0],
            c * a[1] + sn * b[1],
            c * a[2] + sn * b[2],
          ];
        }
      } else if (
        preparedEntry !== null &&
        preparedEntry.bearingCross !== undefined &&
        wvPrepared !== null
      ) {
        const declared: IAutoMovieLoftRelief.IBearing = relief.bearing!;
        const phi0: number = evalNet0(
          declared.turn,
          relief.columns,
          preparedEntry.iu,
          preparedEntry.wu,
          ivPrepared,
          wvPrepared,
        );
        const psi0: number =
          declared.tilt === undefined
            ? 0
            : evalNet0(
                declared.tilt,
                relief.columns,
                preparedEntry.iu,
                preparedEntry.wu,
                ivPrepared,
                wvPrepared,
              );
        const cf: number = cosBinary64(phi0);
        const sf: number = sinBinary64(phi0);
        const cp: number = cosBinary64(psi0);
        const sp: number = sinBinary64(psi0);
        const g: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
          [cf, relief.axis],
          [sf, relief.turn!],
        ]);
        dir = AutoMovieGeometrySolidVector.combine([
          [cp, g],
          [sp, preparedEntry.bearingCross],
        ]);
      } else {
        const e: ReturnType<typeof along> = along(relief, s, t);
        if (!e.success) return e;
        dir = e.value;
      }
      dx += d * dir[0];
      dy += d * dir[1];
      dz += d * dir[2];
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

function evalNet0(
  net: readonly number[],
  columns: number,
  iu: number,
  wu: readonly number[],
  iv: number,
  wv: readonly number[],
): number {
  let sum: number = 0;
  for (let a: number = 0; a < 4; ++a) {
    const rowOffset: number = (iu + a) * columns + iv;
    const wua: number = wu[a]!;
    for (let b: number = 0; b < 4; ++b)
      sum += wua * wv[b]! * net[rowOffset + b]!;
  }
  return sum;
}

interface IPreparedPointRelief {
  readonly relief: IAutoMovieLoftRelief;
  readonly phaseStart: number;
  readonly span: number;
  readonly phaseCenter: number;
  readonly stationSpan: number;
  readonly iu: number;
  readonly wu: readonly number[];
  readonly du: readonly number[] | null;
  readonly bearingCross: AutoMovieVector3Tuple | undefined;
}
