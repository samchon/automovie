import { AutoMovieGeometryLoftCapSource } from "../../../geometry/loft/AutoMovieGeometryLoftCapSource";
import { AutoMovieGeometryResultOperations } from "../../../operations/AutoMovieGeometryResultOperations";
import { AutoMovieGeometrySplineCurve } from "../../../geometry/curve/AutoMovieGeometrySplineCurve";
import { AutoMovieGeometryViewLoftInputsOperations } from "../../../operations/AutoMovieGeometryViewLoftInputsOperations";
import type {
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { prepareReliefJet1Station } from "../../loft/engineLoftReliefCompose/prepareReliefJet1Station";

import type { ILift } from "./ILift";
import type { IPreparedSampler1 } from "./IPreparedSampler1";
import type { IStation } from "./IStation";
import type { ISurfaceJet1 } from "./ISurfaceJet1";
import { applyLiftFirstOrder } from "./applyLiftFirstOrder";
import { fill } from "./fill";
import { stationOf } from "./stationOf";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const loftWorldJet1 = AutoMovieGeometryViewLoftInputsOperations.loftWorldJet1;

/**
 * Prepare a first-order station-scoped jet reader `(p, s, t)` and its station
 * frame for a jet-carrying chain at station `s`, matching `sampler(chain, s)`
 * bitwise on `(p, s, t)` and warning/refusal parity while skipping unused
 * second-order derivatives.
 */
export function prepareSampler1(
  chain: IAutoMovieLoftChain,
  s: number,
  withFrame: boolean = true,
): IAutoMovieResult<IPreparedSampler1, IAutoMovieGeometryError, null> {
  const [first, last]: ReturnType<typeof AutoMovieGeometryLoftCapSource.bounds> =
    AutoMovieGeometryLoftCapSource.bounds(chain);
  if (s < first || s > last)
    return refuseGeometry(
      "surface",
      `The requested jet is outside the loft's owned original domain.`,
      {
        path: "$input.s",
        value: s,
      },
    );
  if (chain.solid !== undefined) {
    const surface: IAutoMovieSolidSurface = chain.solid.surface;
    return {
      success: true,
      value: {
        frame: null,
        read(
          t: number,
        ): IAutoMovieResult<ISurfaceJet1, IAutoMovieGeometryError, null> {
          const result: ReturnType<IAutoMovieSolidSurface["jet"]> = surface.jet(
            s,
            t,
          );
          if (!result.success) return result;
          const j: IAutoMovieSolidSurface.IJet = result.value;
          return {
            ...result,
            value: { p: j.p, s: j.u, t: j.v },
          };
        },
      },
    };
  }
  const prepared: ReturnType<typeof stationOf> = stationOf(chain, s, 1);
  if (!prepared.success) return prepared;
  const station: IStation = prepared.value;
  const f0: number[] = station.f[0]!;
  const f1: number[] = station.f[1]!;
  const frame: IAutoMovieLoftSectionFrame | null = withFrame
    ? {
        origin: [f0[0]!, f0[1]!, f0[2]!],
        u: [f0[3]!, f0[4]!, f0[5]!],
        v: [f0[6]!, f0[7]!, f0[8]!],
      }
    : null;
  const n: number = chain.order;
  const applyRelief: ReturnType<typeof prepareReliefJet1Station> =
    prepareReliefJet1Station(chain.reliefs ?? [], s);
  const preparedWarnings: readonly IAutoMovieGeometryError[] | undefined =
    prepared.warnings;

  return {
    success: true,
    value: {
      frame,
      read(
        t: number,
      ): IAutoMovieResult<ISurfaceJet1, IAutoMovieGeometryError, null> {
        fill(station, n, t);
        const source:
          | ReturnType<NonNullable<IStation["native1"]>>
          | ReturnType<NonNullable<IStation["native"]>>
          | undefined =
          station.native1 !== undefined && station.native1 !== null
            ? station.native1(t)
            : station.native?.(t);
        if (source?.success === false)
          return preparedWarnings === undefined
            ? source
            : {
                ...source,
                warnings: [...preparedWarnings, ...(source.warnings ?? [])],
              };
        let localP: readonly [number, number];
        let localS: readonly [number, number];
        let localT: readonly [number, number];
        if (source !== undefined) {
          localP = source.value.p;
          localS = source.value.s;
          localT = source.value.t;
        } else {
          const c: number[][] = station.controls!.c;
          const q0: [number, number, number, number] =
            AutoMovieGeometrySplineCurve.evaluate(c[0]!, n, t);
          const q1: [number, number, number, number] =
            AutoMovieGeometrySplineCurve.evaluate(c[1]!, n, t);
          localP = [q0[0], q0[1]];
          localS = [q1[0], q1[1]];
          localT = [q0[2], q0[3]];
        }
        const jet: ISurfaceJet1 = loftWorldJet1(
          localP,
          localS,
          localT,
          f0,
          f1,
        );
        if (station.lift !== undefined) {
          const liftPrepared: ILift = station.lift;
          const h0: [number, number, number, number] =
            AutoMovieGeometrySplineCurve.evaluate(liftPrepared.c[0]!, n, t);
          const h1: [number, number, number, number] =
            AutoMovieGeometrySplineCurve.evaluate(liftPrepared.c[1]!, n, t);
          applyLiftFirstOrder(
            jet,
            liftPrepared.directions[0]!,
            liftPrepared.directions[1]!,
            h0[0],
            h1[0],
            h0[2],
          );
        }
        let result: IAutoMovieResult<ISurfaceJet1, IAutoMovieGeometryError, null>;
        if (applyRelief === null) {
          result = { success: true, value: jet };
        } else {
          const relief: IAutoMovieResult<null, IAutoMovieGeometryError> =
            applyRelief(jet, t);
          result = relief.success ? { ...relief, value: jet } : relief;
        }
        if (preparedWarnings === undefined && source?.warnings === undefined)
          return result;
        return {
          ...result,
          warnings: [
            ...(preparedWarnings ?? []),
            ...(source?.warnings ?? []),
            ...(result.warnings ?? []),
          ],
        };
      },
    },
  };
}
