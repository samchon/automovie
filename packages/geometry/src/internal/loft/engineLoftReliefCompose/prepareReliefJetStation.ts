import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";
import type { IAutoMovieLoftSurfaceJet } from "../../../geometry/loft/IAutoMovieLoftSurfaceJet";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import * as AutoMovieGeometryLoftReliefOperations from "../../../operations/AutoMovieGeometryLoftReliefOperations";
import type { IPreparedReliefStationEntry } from "./IPreparedReliefStationEntry";
import { applyReliefBearingDisplacement1 } from "./applyReliefBearingDisplacement1";
import { applyReliefDirectionDisplacement1 } from "./applyReliefDirectionDisplacement1";
import { composeReliefBearing1 } from "./composeReliefBearing1";
import { evalPreparedReliefNet } from "./evalPreparedReliefNet";
import { fillReliefStationBasis } from "./fillReliefStationBasis";
import { prepareReliefStationEntries } from "./prepareReliefStationEntries";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

const positiveModulo = AutoMovieGeometryMath.positiveModulo;
const bearing = AutoMovieGeometryLoftReliefOperations.bearing;
const direction = AutoMovieGeometryLoftReliefOperations.direction;
const reliefJet = AutoMovieGeometryLoftReliefOperations.jet;
const second = AutoMovieGeometryLoftReliefOperations.second;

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
  const active: (IPreparedReliefStationEntry | IAutoMovieLoftRelief)[] =
    prepareReliefStationEntries(reliefs, s);
  if (active.length === 0) return null;

  return function applyPreparedReliefJet(
    target: IAutoMovieLoftSurfaceJet,
    t: number,
  ): IAutoMovieResult<null, IAutoMovieGeometryError> {
    let value: IAutoMovieLoftSurfaceJet | null = null;
    for (let i: number = 0; i < active.length; ++i) {
      const entry: IPreparedReliefStationEntry | IAutoMovieLoftRelief =
        active[i]!;
      let relief: IAutoMovieLoftRelief;
      let h0: number;
      let h1: number;
      let h2: number;
      let h3: number;
      let h4: number;
      let h5: number;
      let preparedEntry: IPreparedReliefStationEntry | null = null;
      let ivPrepared: number = 0;
      let wvPrepared: readonly number[] | null = null;
      let dvPrepared: readonly number[] | null = null;
      let evPrepared: readonly number[] | null = null;
      if ("relief" in entry) {
        preparedEntry = entry;
        relief = entry.relief;
        const offset: number = positiveModulo(
          t - entry.phaseStart,
          2 * Math.PI,
        );
        if (offset >= entry.span) continue;
        fillReliefStationBasis(entry);
        const [iv, wv, dv, ev] = second(
          (offset / entry.span) * (relief.columns - 3),
          relief.columns,
        );
        ivPrepared = iv;
        wvPrepared = wv;
        dvPrepared = dv;
        evPrepared = ev;
        const h: [number, number, number, number, number, number] =
          evalPreparedReliefNet(
            relief.heights,
            relief.columns,
            entry.iu,
            entry.wu,
            entry.du,
            entry.eu,
            iv,
            wv,
            dv,
            ev,
            entry.su,
            entry.sv,
          );
        h0 = h[0];
        h1 = h[1];
        h2 = h[2];
        h3 = h[3];
        h4 = h[4];
        h5 = h[5];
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
            evalPreparedReliefNet(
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
              : evalPreparedReliefNet(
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
          const c: AutoMovieVector3Tuple = preparedEntry.bearingCross;
          const firstOrder: ReturnType<typeof composeReliefBearing1> =
            composeReliefBearing1(relief.axis, relief.turn!, c, phi, psi);
          const { g, hVec, cp, sp } = firstOrder;
          e = firstOrder.e;
          es = firstOrder.es;
          et = firstOrder.et;
          ess = AutoMovieGeometrySolidVector.combine([
            [-cp * (psi[1] * psi[1] + phi[1] * phi[1]) - sp * psi[3], g],
            [cp * phi[3] - sp * (psi[1] * phi[1] + psi[1] * phi[1]), hVec],
            [cp * psi[3] - sp * psi[1] * psi[1], c],
          ]);
          est = AutoMovieGeometrySolidVector.combine([
            [-cp * (psi[1] * psi[2] + phi[1] * phi[2]) - sp * psi[4], g],
            [cp * phi[4] - sp * (psi[1] * phi[2] + psi[2] * phi[1]), hVec],
            [cp * psi[4] - sp * psi[1] * psi[2], c],
          ]);
          ett = AutoMovieGeometrySolidVector.combine([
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
        applyReliefBearingDisplacement1(value, e, es, et, h0, h1, h2);
        value.ss = AutoMovieGeometrySolidVector.sum(
          value.ss,
          AutoMovieGeometrySolidVector.scale(e, h3),
          AutoMovieGeometrySolidVector.scale(es, 2 * h1),
          AutoMovieGeometrySolidVector.scale(ess, h0),
        );
        value.st = AutoMovieGeometrySolidVector.sum(
          value.st,
          AutoMovieGeometrySolidVector.scale(e, h4),
          AutoMovieGeometrySolidVector.scale(et, h1),
          AutoMovieGeometrySolidVector.scale(es, h2),
          AutoMovieGeometrySolidVector.scale(est, h0),
        );
        value.tt = AutoMovieGeometrySolidVector.sum(
          value.tt,
          AutoMovieGeometrySolidVector.scale(e, h5),
          AutoMovieGeometrySolidVector.scale(et, 2 * h2),
          AutoMovieGeometrySolidVector.scale(ett, h0),
        );
        continue;
      }
      let e: AutoMovieVector3Tuple;
      let e1: AutoMovieVector3Tuple;
      let e2: AutoMovieVector3Tuple;
      if (preparedEntry !== null) {
        const a: AutoMovieVector3Tuple = relief.axis;
        if (relief.turn === undefined) {
          e = a;
          e1 = [0, 0, 0];
          e2 = [0, 0, 0];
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
          e2 = [-e[0], -e[1], -e[2]];
        }
      } else {
        const [dir0, dir1, dir2]: [
          AutoMovieVector3Tuple,
          AutoMovieVector3Tuple,
          AutoMovieVector3Tuple,
        ] = direction(relief, t);
        e = dir0;
        e1 = dir1;
        e2 = dir2;
      }
      applyReliefDirectionDisplacement1(value, e, e1, h0, h1, h2);
      value.ss = AutoMovieGeometrySolidVector.sum(
        value.ss,
        AutoMovieGeometrySolidVector.scale(e, h3),
      );
      value.st = AutoMovieGeometrySolidVector.sum(
        AutoMovieGeometrySolidVector.sum(
          value.st,
          AutoMovieGeometrySolidVector.scale(e, h4),
        ),
        AutoMovieGeometrySolidVector.scale(e1, h1),
      );
      value.tt = AutoMovieGeometrySolidVector.sum(
        AutoMovieGeometrySolidVector.sum(
          AutoMovieGeometrySolidVector.sum(
            value.tt,
            AutoMovieGeometrySolidVector.scale(e, h5),
          ),
          AutoMovieGeometrySolidVector.scale(e1, 2 * h2),
        ),
        AutoMovieGeometrySolidVector.scale(e2, h0),
      );
    }
    if (value !== null) Object.assign(target, value);
    return { success: true, value: null };
  };
}
