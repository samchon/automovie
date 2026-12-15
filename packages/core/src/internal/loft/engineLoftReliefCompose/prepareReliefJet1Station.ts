import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftRelief,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../../geometry/AutoMovieCoreSolidVector";
import { basis } from "../engineLoftRelief/basis";
import { bearing } from "../engineLoftRelief/bearing";
import { direction } from "../engineLoftRelief/direction";
import { jet as reliefJet } from "../engineLoftRelief/jet";
import { width } from "../engineLoftRelief/width";
import { wrap } from "../engineLoftRelief/wrap";

/**
 * Prepare a first-order station-scoped relief displacement applicator for
 * `(p, s, t)` surface jets.
 *
 * Pre-filters reliefs to those whose station window `(start, end)` strictly
 * contains `s`, precomputes first-order station B-spline bases once per
 * station, and reuses the same basis for unshifted bearing fields while
 * omitting unused second-order derivatives.
 */
export function prepareReliefJet1Station(
  reliefs: readonly IAutoMovieLoftRelief[],
  s: number,
):
  | ((
      target: {
        p: AutoMovieVector3Tuple;
        s: AutoMovieVector3Tuple;
        t: AutoMovieVector3Tuple;
      },
      t: number,
    ) => IAutoMovieResult<null, IAutoMovieGeometryError>)
  | null {
  if (reliefs.length === 0) return null;
  const active: (IPreparedJet1Relief | IAutoMovieLoftRelief)[] = [];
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
    const su: number = (relief.rows - 3) / (s1 - s0);
    const sv: number = (relief.columns - 3) / span;
    const [iu, wu, du] = basis(
      ((s - s0) / (s1 - s0)) * (relief.rows - 3),
      relief.rows,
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
    active.push({ relief, span, su, sv, iu, wu, du, bearingCross });
  }
  if (active.length === 0) return null;

  /** Evaluate value and first partials of one unshifted tensor-product net. */
  function evalPreparedNet1(
    net: readonly number[],
    columns: number,
    iu: number,
    wu: readonly number[],
    du: readonly number[],
    iv: number,
    wv: readonly number[],
    dv: readonly number[],
    su: number,
    sv: number,
  ): [number, number, number] {
    let f0: number = 0;
    let f1: number = 0;
    let f2: number = 0;
    for (let a: number = 0; a < 4; ++a) {
      const rowOffset: number = (iu + a) * columns + iv;
      const wua: number = wu[a]!;
      const dua: number = du[a]!;
      for (let b: number = 0; b < 4; ++b) {
        const h: number = net[rowOffset + b]!;
        const wvb: number = wv[b]!;
        const dvb: number = dv[b]!;
        f0 += wua * wvb * h;
        f1 += dua * wvb * h * su;
        f2 += wua * dvb * h * sv;
      }
    }
    return [f0, f1, f2];
  }

  return function applyPreparedReliefJet1(
    target: {
      p: AutoMovieVector3Tuple;
      s: AutoMovieVector3Tuple;
      t: AutoMovieVector3Tuple;
    },
    t: number,
  ): IAutoMovieResult<null, IAutoMovieGeometryError> {
    let value: {
      p: AutoMovieVector3Tuple;
      s: AutoMovieVector3Tuple;
      t: AutoMovieVector3Tuple;
    } | null = null;
    for (let i: number = 0; i < active.length; ++i) {
      const entry: IPreparedJet1Relief | IAutoMovieLoftRelief = active[i]!;
      let relief: IAutoMovieLoftRelief;
      let h0: number;
      let h1: number;
      let h2: number;
      let preparedEntry: IPreparedJet1Relief | null = null;
      let ivPrepared: number = 0;
      let wvPrepared: readonly number[] | null = null;
      let dvPrepared: readonly number[] | null = null;
      if ("relief" in entry) {
        preparedEntry = entry;
        relief = entry.relief;
        const offset: number = wrap(t - relief.phases.start);
        if (offset >= entry.span) continue;
        const [iv, wv, dv] = basis(
          (offset / entry.span) * (relief.columns - 3),
          relief.columns,
        );
        ivPrepared = iv;
        wvPrepared = wv;
        dvPrepared = dv;
        const heights: readonly number[] = relief.heights;
        const columns: number = relief.columns;
        const iu: number = entry.iu;
        const wu: readonly number[] = entry.wu;
        const du: readonly number[] = entry.du;
        const su: number = entry.su;
        const sv: number = entry.sv;
        h0 = 0;
        h1 = 0;
        h2 = 0;
        for (let a: number = 0; a < 4; ++a) {
          const rowOffset: number = (iu + a) * columns + iv;
          const wua: number = wu[a]!;
          const dua: number = du[a]!;
          for (let b: number = 0; b < 4; ++b) {
            const h: number = heights[rowOffset + b]!;
            const wvb: number = wv[b]!;
            const dvb: number = dv[b]!;
            h0 += wua * wvb * h;
            h1 += dua * wvb * h * su;
            h2 += wua * dvb * h * sv;
          }
        }
      } else {
        relief = entry;
        const h: number[] = reliefJet(relief, s, t);
        h0 = h[0]!;
        h1 = h[1]!;
        h2 = h[2]!;
      }
      if (h0 === 0 && h1 === 0 && h2 === 0) continue;
      value ??= { p: target.p, s: target.s, t: target.t };
      if (relief.bearing !== undefined) {
        let e: AutoMovieVector3Tuple;
        let es: AutoMovieVector3Tuple;
        let et: AutoMovieVector3Tuple;
        if (
          preparedEntry !== null &&
          preparedEntry.bearingCross !== undefined &&
          wvPrepared !== null &&
          dvPrepared !== null
        ) {
          const declared: IAutoMovieLoftRelief.IBearing = relief.bearing;
          const phi: [number, number, number] = evalPreparedNet1(
            declared.turn,
            relief.columns,
            preparedEntry.iu,
            preparedEntry.wu,
            preparedEntry.du,
            ivPrepared,
            wvPrepared,
            dvPrepared,
            preparedEntry.su,
            preparedEntry.sv,
          );
          const psi: [number, number, number] =
            declared.tilt === undefined
              ? [0, 0, 0]
              : evalPreparedNet1(
                  declared.tilt,
                  relief.columns,
                  preparedEntry.iu,
                  preparedEntry.wu,
                  preparedEntry.du,
                  ivPrepared,
                  wvPrepared,
                  dvPrepared,
                  preparedEntry.su,
                  preparedEntry.sv,
                );
          const cf: number = Math.cos(phi[0]);
          const sf: number = Math.sin(phi[0]);
          const cp: number = Math.cos(psi[0]);
          const sp: number = Math.sin(psi[0]);
          const a: AutoMovieVector3Tuple = relief.axis;
          const b: AutoMovieVector3Tuple = relief.turn!;
          const c: AutoMovieVector3Tuple = preparedEntry.bearingCross;
          const g: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.combine([
            [cf, a],
            [sf, b],
          ]);
          const hVec: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.combine([
            [-sf, a],
            [cf, b],
          ]);
          e = AutoMovieCoreSolidVector.combine([
            [cp, g],
            [sp, c],
          ]);
          es = AutoMovieCoreSolidVector.combine([
            [-sp * psi[1], g],
            [cp * phi[1], hVec],
            [cp * psi[1], c],
          ]);
          et = AutoMovieCoreSolidVector.combine([
            [-sp * psi[2], g],
            [cp * phi[2], hVec],
            [cp * psi[2], c],
          ]);
        } else {
          const fieldResult: ReturnType<typeof bearing> = bearing(relief, s, t);
          if (!fieldResult.success) return fieldResult;
          e = fieldResult.value.direction;
          es = fieldResult.value.station;
          et = fieldResult.value.phase;
        }
        value.p = AutoMovieCoreSolidVector.sum(
          value.p,
          AutoMovieCoreSolidVector.scale(e, h0),
        );
        value.s = AutoMovieCoreSolidVector.sum(
          value.s,
          AutoMovieCoreSolidVector.scale(e, h1),
          AutoMovieCoreSolidVector.scale(es, h0),
        );
        value.t = AutoMovieCoreSolidVector.sum(
          value.t,
          AutoMovieCoreSolidVector.scale(e, h2),
          AutoMovieCoreSolidVector.scale(et, h0),
        );
        continue;
      }
      const [e, e1]: [
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
      ] = direction(relief, t);
      value.p = AutoMovieCoreSolidVector.sum(
        value.p,
        AutoMovieCoreSolidVector.scale(e, h0),
      );
      value.s = AutoMovieCoreSolidVector.sum(
        value.s,
        AutoMovieCoreSolidVector.scale(e, h1),
      );
      value.t = AutoMovieCoreSolidVector.sum(
        AutoMovieCoreSolidVector.sum(
          value.t,
          AutoMovieCoreSolidVector.scale(e, h2),
        ),
        AutoMovieCoreSolidVector.scale(e1, h0),
      );
    }
    if (value !== null) {
      target.p = value.p;
      target.s = value.s;
      target.t = value.t;
    }
    return { success: true, value: null };
  };
}

interface IPreparedJet1Relief {
  readonly relief: IAutoMovieLoftRelief;
  readonly span: number;
  readonly su: number;
  readonly sv: number;
  readonly iu: number;
  readonly wu: readonly number[];
  readonly du: readonly number[];
  readonly bearingCross: AutoMovieVector3Tuple | undefined;
}
