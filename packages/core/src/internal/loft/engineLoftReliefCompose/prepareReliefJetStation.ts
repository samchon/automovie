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
    active.push({ relief, span, su, sv, iu, wu, du, eu });
  }
  if (active.length === 0) return null;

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
      if ("relief" in entry) {
        relief = entry.relief;
        const offset: number = wrap(t - relief.phases.start);
        if (offset >= entry.span) continue;
        const [iv, wv, dv, ev] = second(
          (offset / entry.span) * (relief.columns - 3),
          relief.columns,
        );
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
        const fieldResult: ReturnType<typeof bearing> = bearing(relief, s, t);
        if (!fieldResult.success) return fieldResult;
        const {
          direction: e,
          station: es,
          phase: et,
          stationSecond: ess,
          stationPhase: est,
          phaseSecond: ett,
        } = fieldResult.value;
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
}
