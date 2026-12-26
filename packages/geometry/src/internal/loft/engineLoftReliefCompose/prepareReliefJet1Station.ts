import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import * as AutoMovieGeometryLoftReliefOperations from "../../../operations/AutoMovieGeometryLoftReliefOperations";
import type { IPreparedReliefStationEntry } from "./IPreparedReliefStationEntry";
import { applyReliefBearingDisplacement1 } from "./applyReliefBearingDisplacement1";
import { applyReliefDirectionDisplacement1 } from "./applyReliefDirectionDisplacement1";
import { composeReliefBearing1 } from "./composeReliefBearing1";
import { evalPreparedReliefNet1 } from "./evalPreparedReliefNet1";
import { fillReliefStationBasis } from "./fillReliefStationBasis";
import { hasNonZeroReliefSecondPartials } from "./hasNonZeroReliefSecondPartials";
import { prepareReliefStationEntries } from "./prepareReliefStationEntries";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

const positiveModulo = AutoMovieGeometryMath.positiveModulo;
const basis = AutoMovieGeometryLoftReliefOperations.basis;
const bearing = AutoMovieGeometryLoftReliefOperations.bearing;
const direction = AutoMovieGeometryLoftReliefOperations.direction;
const reliefJet = AutoMovieGeometryLoftReliefOperations.jet;

/**
 * Prepare a first-order station-scoped relief displacement applicator for
 * `(p, s, t)` surface jets.
 *
 * Shares station preparation, bearing composition, and first-order
 * displacement with `prepareReliefJetStation`. When `(h, h_s, h_t)` all
 * vanish, evaluates the canonical second-order zero predicate `(h_ss, h_st,
 * h_tt)` so refusal and signed-zero behavior remain identical to full `jet`.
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
  const active: (IPreparedReliefStationEntry | IAutoMovieLoftRelief)[] =
    prepareReliefStationEntries(reliefs, s);
  if (active.length === 0) return null;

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
      const entry: IPreparedReliefStationEntry | IAutoMovieLoftRelief =
        active[i]!;
      let relief: IAutoMovieLoftRelief;
      let h0: number;
      let h1: number;
      let h2: number;
      let preparedEntry: IPreparedReliefStationEntry | null = null;
      let ivPrepared: number = 0;
      let wvPrepared: readonly number[] | null = null;
      let dvPrepared: readonly number[] | null = null;
      if ("relief" in entry) {
        preparedEntry = entry;
        relief = entry.relief;
        const offset: number = positiveModulo(
          t - entry.phaseStart,
          2 * Math.PI,
        );
        if (offset >= entry.span) continue;
        fillReliefStationBasis(entry);
        const vCoord: number = (offset / entry.span) * (relief.columns - 3);
        const [iv, wv, dv] = basis(vCoord, relief.columns);
        ivPrepared = iv;
        wvPrepared = wv;
        dvPrepared = dv;
        const h: [number, number, number] = evalPreparedReliefNet1(
          relief.heights,
          relief.columns,
          entry.iu,
          entry.wu,
          entry.du,
          iv,
          wv,
          dv,
          entry.su,
          entry.sv,
        );
        h0 = h[0];
        h1 = h[1];
        h2 = h[2];
        if (
          h0 === 0 &&
          h1 === 0 &&
          h2 === 0 &&
          !hasNonZeroReliefSecondPartials(
            relief.heights,
            relief.columns,
            entry.iu,
            entry.wu,
            entry.du,
            entry.eu,
            iv,
            vCoord,
            wv,
            dv,
            entry.su,
            entry.sv,
          )
        )
          continue;
      } else {
        relief = entry;
        const h: number[] = reliefJet(relief, s, t);
        h0 = h[0]!;
        h1 = h[1]!;
        h2 = h[2]!;
        if (
          h0 === 0 &&
          h1 === 0 &&
          h2 === 0 &&
          h[3] === 0 &&
          h[4] === 0 &&
          h[5] === 0
        )
          continue;
      }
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
          const phi: [number, number, number] = evalPreparedReliefNet1(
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
              : evalPreparedReliefNet1(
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
          const firstOrder: ReturnType<typeof composeReliefBearing1> =
            composeReliefBearing1(
              relief.axis,
              relief.turn!,
              preparedEntry.bearingCross,
              phi,
              psi,
            );
          e = firstOrder.e;
          es = firstOrder.es;
          et = firstOrder.et;
        } else {
          const fieldResult: ReturnType<typeof bearing> = bearing(relief, s, t);
          if (!fieldResult.success) return fieldResult;
          e = fieldResult.value.direction;
          es = fieldResult.value.station;
          et = fieldResult.value.phase;
        }
        applyReliefBearingDisplacement1(value, e, es, et, h0, h1, h2);
        continue;
      }
      let e: AutoMovieVector3Tuple;
      let e1: AutoMovieVector3Tuple;
      if (preparedEntry !== null) {
        const a: AutoMovieVector3Tuple = relief.axis;
        if (relief.turn === undefined) {
          e = a;
          e1 = [0, 0, 0];
        } else {
          const b: AutoMovieVector3Tuple = relief.turn;
          const x: number = t - preparedEntry.phaseCenter;
          const c: number = cosBinary64(x);
          const sn: number = sinBinary64(x);
          e = [
            c * a[0] + sn * b[0],
            c * a[1] + sn * b[1],
            c * a[2] + sn * b[2],
          ];
          e1 = [
            c * b[0] - sn * a[0],
            c * b[1] - sn * a[1],
            c * b[2] - sn * a[2],
          ];
        }
      } else {
        const [dir0, dir1]: [
          AutoMovieVector3Tuple,
          AutoMovieVector3Tuple,
          AutoMovieVector3Tuple,
        ] = direction(relief, t);
        e = dir0;
        e1 = dir1;
      }
      applyReliefDirectionDisplacement1(value, e, e1, h0, h1, h2);
    }
    if (value !== null) {
      target.p = value.p;
      target.s = value.s;
      target.t = value.t;
    }
    return { success: true, value: null };
  };
}
