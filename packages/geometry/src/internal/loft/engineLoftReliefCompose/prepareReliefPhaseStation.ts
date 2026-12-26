import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";
import type { IAutoMovieLoftSurfaceJet } from "../../../geometry/loft/IAutoMovieLoftSurfaceJet";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import * as AutoMovieGeometryLoftReliefComposeOperations from "../../../operations/AutoMovieGeometryLoftReliefComposeOperations";
import * as AutoMovieGeometryLoftReliefOperations from "../../../operations/AutoMovieGeometryLoftReliefOperations";
import type { IPreparedReliefStationEntry } from "./IPreparedReliefStationEntry";
import { composeReliefBearing1 } from "./composeReliefBearing1";
import { evalPreparedReliefNet1 } from "./evalPreparedReliefNet1";
import { fillReliefStationBasis } from "./fillReliefStationBasis";
import { prepareReliefStationEntries } from "./prepareReliefStationEntries";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

const positiveModulo = AutoMovieGeometryMath.positiveModulo;
const basis = AutoMovieGeometryLoftReliefOperations.basis;
const bearing = AutoMovieGeometryLoftReliefOperations.bearing;
const direction = AutoMovieGeometryLoftReliefOperations.direction;
const height = AutoMovieGeometryLoftReliefOperations.height;
const admitPole = AutoMovieGeometryLoftReliefComposeOperations.admitPole;

/**
 * Prepare a station-scoped relief displacement applicator for phase readings
 * `(p, t)`.
 *
 * Shares station B-spline basis, phase window, and bearing cross-product
 * precomputation with `prepareReliefStationEntries`, while retaining any
 * out-of-window relief with an invalid declared bearing so refusal behavior
 * stays identical to `phase`.
 */
export function prepareReliefPhaseStation(
  reliefs: readonly IAutoMovieLoftRelief[],
  s: number,
  collapsed: boolean = false,
):
  | ((
      target: Pick<IAutoMovieLoftSurfaceJet, "p" | "t">,
      t: number,
    ) => IAutoMovieResult<null, IAutoMovieGeometryError>)
  | null {
  if (reliefs.length === 0) return null;
  const active: (IPreparedReliefStationEntry | IAutoMovieLoftRelief)[] =
    prepareReliefStationEntries(reliefs, s);
  for (let i: number = 0; i < reliefs.length; ++i) {
    const relief: IAutoMovieLoftRelief = reliefs[i]!;
    const stations: IAutoMovieLoftRelief["stations"] = relief.stations;
    if (s > stations.start && s < stations.end) continue;
    const declared: IAutoMovieLoftRelief.IBearing | undefined = relief.bearing;
    if (declared === undefined) continue;
    const size: number = relief.rows * relief.columns;
    if (
      relief.turn === undefined ||
      declared.turn.length !== size ||
      (declared.tilt !== undefined && declared.tilt.length !== size)
    )
      active.push(relief);
  }
  if (active.length === 0) return null;

  return function applyPreparedReliefPhase(
    target: Pick<IAutoMovieLoftSurfaceJet, "p" | "t">,
    t: number,
  ): IAutoMovieResult<null, IAutoMovieGeometryError> {
    const p: AutoMovieVector3Tuple = [target.p[0], target.p[1], target.p[2]];
    const dt: AutoMovieVector3Tuple = [target.t[0], target.t[1], target.t[2]];
    let moved: boolean = false;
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
        if (offset >= entry.span) {
          if (relief.bearing !== undefined && entry.bearingCross === undefined) {
            const invalid: ReturnType<typeof bearing> = bearing(relief, s, t);
            if (!invalid.success) return invalid;
          }
          continue;
        }
        fillReliefStationBasis(entry);
        const [iv, wv, dv] = basis(
          (offset / entry.span) * (relief.columns - 3),
          relief.columns,
        );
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
      } else {
        relief = entry;
        const h: [number, number, number] = height(relief, s, t);
        h0 = h[0];
        h1 = h[1];
        h2 = h[2];
      }
      if (collapsed) {
        const pole: ReturnType<typeof admitPole> = admitPole(
          [h0, h1, h2],
          true,
        );
        if (!pole.success) return pole;
      }
      let e: AutoMovieVector3Tuple;
      let e1: AutoMovieVector3Tuple;
      if (relief.bearing !== undefined) {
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
          e1 = firstOrder.et;
        } else {
          const fieldResult: ReturnType<typeof bearing> = bearing(relief, s, t);
          if (!fieldResult.success) return fieldResult;
          e = fieldResult.value.direction;
          e1 = fieldResult.value.phase;
        }
      } else if (preparedEntry !== null) {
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
      p[0] += h0 * e[0];
      p[1] += h0 * e[1];
      p[2] += h0 * e[2];
      dt[0] += h2 * e[0] + h0 * e1[0];
      dt[1] += h2 * e[1] + h0 * e1[1];
      dt[2] += h2 * e[2] + h0 * e1[2];
      moved = true;
    }
    if (moved) {
      target.p[0] = p[0];
      target.p[1] = p[1];
      target.p[2] = p[2];
      target.t[0] = dt[0];
      target.t[1] = dt[1];
      target.t[2] = dt[2];
    }
    return { success: true, value: null };
  };
}
