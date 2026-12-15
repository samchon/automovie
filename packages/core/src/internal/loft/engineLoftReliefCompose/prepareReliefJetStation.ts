import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftRelief,
  IAutoMovieLoftSurfaceJet,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../../geometry/AutoMovieCoreSolidVector";
import { bearing } from "../engineLoftRelief/bearing";
import { direction } from "../engineLoftRelief/direction";
import { jet as reliefJet } from "../engineLoftRelief/jet";
import { second } from "../engineLoftRelief/second";
import { width } from "../engineLoftRelief/width";
import { wrap } from "../engineLoftRelief/wrap";

/**
 * Prepare a station-scoped relief displacement applicator for surface jets.
 *
 * Pre-filters reliefs to those whose station window `(start, end)` strictly
 * contains `s` and precomputes each unshifted relief's second-order station
 * B-spline basis once per station. Returns `null` when no relief can displace
 * at `s`, preserving bit-identical results with `jet`.
 */
export function prepareReliefJetStation(
  reliefs: readonly IAutoMovieLoftRelief[],
  s: number,
):
  | ((
      target: IAutoMovieLoftSurfaceJet,
      t: number,
    ) => IAutoMovieResult<null, IAutoMovieGeometryError>)
  | null {
  if (reliefs.length === 0) return null;
  const active: (IPreparedJetRelief | IAutoMovieLoftRelief)[] = [];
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
    const [iu, wu, du, eu] = second(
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
    active.push({ relief, span, su, sv, iu, wu, du, eu, bearingCross });
  }
  if (active.length === 0) return null;

  /** Evaluate one unshifted tensor-product net using precomputed B-spline bases. */
  function evalPreparedNet(
    net: readonly number[],
    columns: number,
    iu: number,
    wu: readonly number[],
    du: readonly number[],
    eu: readonly number[],
    iv: number,
    wv: readonly number[],
    dv: readonly number[],
    ev: readonly number[],
    su: number,
    sv: number,
  ): [number, number, number, number, number, number] {
    let f0: number = 0;
    let f1: number = 0;
    let f2: number = 0;
    let f3: number = 0;
    let f4: number = 0;
    let f5: number = 0;
    for (let a: number = 0; a < 4; ++a) {
      const rowOffset: number = (iu + a) * columns + iv;
      const wua: number = wu[a]!;
      const dua: number = du[a]!;
      const eua: number = eu[a]!;
      for (let b: number = 0; b < 4; ++b) {
        const h: number = net[rowOffset + b]!;
        const wvb: number = wv[b]!;
        const dvb: number = dv[b]!;
        const evb: number = ev[b]!;
        f0 += wua * wvb * h;
        f1 += dua * wvb * h * su;
        f2 += wua * dvb * h * sv;
        f3 += eua * wvb * h * su * su;
        f4 += dua * dvb * h * su * sv;
        f5 += wua * evb * h * sv * sv;
      }
    }
    return [f0, f1, f2, f3, f4, f5];
  }

  return function applyPreparedReliefJet(
    target: IAutoMovieLoftSurfaceJet,
    t: number,
  ): IAutoMovieResult<null, IAutoMovieGeometryError> {
    let value: IAutoMovieLoftSurfaceJet | null = null;
    for (let i: number = 0; i < active.length; ++i) {
      const entry: IPreparedJetRelief | IAutoMovieLoftRelief = active[i]!;
      let relief: IAutoMovieLoftRelief;
      let h0: number;
      let h1: number;
      let h2: number;
      let h3: number;
      let h4: number;
      let h5: number;
      let preparedEntry: IPreparedJetRelief | null = null;
      let ivPrepared: number = 0;
      let wvPrepared: readonly number[] | null = null;
      let dvPrepared: readonly number[] | null = null;
      let evPrepared: readonly number[] | null = null;
      if ("relief" in entry) {
        preparedEntry = entry;
        relief = entry.relief;
        const offset: number = wrap(t - relief.phases.start);
        if (offset >= entry.span) continue;
        const [iv, wv, dv, ev] = second(
          (offset / entry.span) * (relief.columns - 3),
          relief.columns,
        );
        ivPrepared = iv;
        wvPrepared = wv;
        dvPrepared = dv;
        evPrepared = ev;
        const heights: readonly number[] = relief.heights;
        const columns: number = relief.columns;
        const iu: number = entry.iu;
        const wu: readonly number[] = entry.wu;
        const du: readonly number[] = entry.du;
        const eu: readonly number[] = entry.eu;
        const su: number = entry.su;
        const sv: number = entry.sv;
        h0 = 0;
        h1 = 0;
        h2 = 0;
        h3 = 0;
        h4 = 0;
        h5 = 0;
        for (let a: number = 0; a < 4; ++a) {
          const rowOffset: number = (iu + a) * columns + iv;
          const wua: number = wu[a]!;
          const dua: number = du[a]!;
          const eua: number = eu[a]!;
          for (let b: number = 0; b < 4; ++b) {
            const h: number = heights[rowOffset + b]!;
            const wvb: number = wv[b]!;
            const dvb: number = dv[b]!;
            const evb: number = ev[b]!;
            h0 += wua * wvb * h;
            h1 += dua * wvb * h * su;
            h2 += wua * dvb * h * sv;
            h3 += eua * wvb * h * su * su;
            h4 += dua * dvb * h * su * sv;
            h5 += wua * evb * h * sv * sv;
          }
        }
      } else {
        relief = entry;
        const h: number[] = reliefJet(relief, s, t);
        h0 = h[0]!;
        h1 = h[1]!;
        h2 = h[2]!;
        h3 = h[3]!;
        h4 = h[4]!;
        h5 = h[5]!;
      }
      if (
        h0 === 0 &&
        h1 === 0 &&
        h2 === 0 &&
        h3 === 0 &&
        h4 === 0 &&
        h5 === 0
      )
        continue;
      value ??= { ...target };
      if (relief.bearing !== undefined) {
        let e: AutoMovieVector3Tuple;
        let es: AutoMovieVector3Tuple;
        let et: AutoMovieVector3Tuple;
        let ess: AutoMovieVector3Tuple;
        let est: AutoMovieVector3Tuple;
        let ett: AutoMovieVector3Tuple;
        if (
          preparedEntry !== null &&
          preparedEntry.bearingCross !== undefined &&
          wvPrepared !== null &&
          dvPrepared !== null &&
          evPrepared !== null
        ) {
          const declared: IAutoMovieLoftRelief.IBearing = relief.bearing;
          const phi: [number, number, number, number, number, number] =
            evalPreparedNet(
              declared.turn,
              relief.columns,
              preparedEntry.iu,
              preparedEntry.wu,
              preparedEntry.du,
              preparedEntry.eu,
              ivPrepared,
              wvPrepared,
              dvPrepared,
              evPrepared,
              preparedEntry.su,
              preparedEntry.sv,
            );
          const psi: [number, number, number, number, number, number] =
            declared.tilt === undefined
              ? [0, 0, 0, 0, 0, 0]
              : evalPreparedNet(
                  declared.tilt,
                  relief.columns,
                  preparedEntry.iu,
                  preparedEntry.wu,
                  preparedEntry.du,
                  preparedEntry.eu,
                  ivPrepared,
                  wvPrepared,
                  dvPrepared,
                  evPrepared,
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
          ess = AutoMovieCoreSolidVector.combine([
            [-cp * (psi[1] * psi[1] + phi[1] * phi[1]) - sp * psi[3], g],
            [cp * phi[3] - sp * (psi[1] * phi[1] + psi[1] * phi[1]), hVec],
            [cp * psi[3] - sp * psi[1] * psi[1], c],
          ]);
          est = AutoMovieCoreSolidVector.combine([
            [-cp * (psi[1] * psi[2] + phi[1] * phi[2]) - sp * psi[4], g],
            [cp * phi[4] - sp * (psi[1] * phi[2] + psi[2] * phi[1]), hVec],
            [cp * psi[4] - sp * psi[1] * psi[2], c],
          ]);
          ett = AutoMovieCoreSolidVector.combine([
            [-cp * (psi[2] * psi[2] + phi[2] * phi[2]) - sp * psi[5], g],
            [cp * phi[5] - sp * (psi[2] * phi[2] + psi[2] * phi[2]), hVec],
            [cp * psi[5] - sp * psi[2] * psi[2], c],
          ]);
        } else {
          const fieldResult: ReturnType<typeof bearing> = bearing(relief, s, t);
          if (!fieldResult.success) return fieldResult;
          e = fieldResult.value.direction;
          es = fieldResult.value.station;
          et = fieldResult.value.phase;
          ess = fieldResult.value.stationSecond;
          est = fieldResult.value.stationPhase;
          ett = fieldResult.value.phaseSecond;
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
        value.ss = AutoMovieCoreSolidVector.sum(
          value.ss,
          AutoMovieCoreSolidVector.scale(e, h3),
          AutoMovieCoreSolidVector.scale(es, 2 * h1),
          AutoMovieCoreSolidVector.scale(ess, h0),
        );
        value.st = AutoMovieCoreSolidVector.sum(
          value.st,
          AutoMovieCoreSolidVector.scale(e, h4),
          AutoMovieCoreSolidVector.scale(et, h1),
          AutoMovieCoreSolidVector.scale(es, h2),
          AutoMovieCoreSolidVector.scale(est, h0),
        );
        value.tt = AutoMovieCoreSolidVector.sum(
          value.tt,
          AutoMovieCoreSolidVector.scale(e, h5),
          AutoMovieCoreSolidVector.scale(et, 2 * h2),
          AutoMovieCoreSolidVector.scale(ett, h0),
        );
        continue;
      }
      const [e, e1, e2]: [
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
      value.ss = AutoMovieCoreSolidVector.sum(
        value.ss,
        AutoMovieCoreSolidVector.scale(e, h3),
      );
      value.st = AutoMovieCoreSolidVector.sum(
        AutoMovieCoreSolidVector.sum(
          value.st,
          AutoMovieCoreSolidVector.scale(e, h4),
        ),
        AutoMovieCoreSolidVector.scale(e1, h1),
      );
      value.tt = AutoMovieCoreSolidVector.sum(
        AutoMovieCoreSolidVector.sum(
          AutoMovieCoreSolidVector.sum(
            value.tt,
            AutoMovieCoreSolidVector.scale(e, h5),
          ),
          AutoMovieCoreSolidVector.scale(e1, 2 * h2),
        ),
        AutoMovieCoreSolidVector.scale(e2, h0),
      );
    }
    if (value !== null) Object.assign(target, value);
    return { success: true, value: null };
  };
}

interface IPreparedJetRelief {
  readonly relief: IAutoMovieLoftRelief;
  readonly span: number;
  readonly su: number;
  readonly sv: number;
  readonly iu: number;
  readonly wu: readonly number[];
  readonly du: readonly number[];
  readonly eu: readonly number[];
  readonly bearingCross: AutoMovieVector3Tuple | undefined;
}
