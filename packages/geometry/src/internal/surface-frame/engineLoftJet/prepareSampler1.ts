import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryLoftCapSource } from "../../../geometry/loft/AutoMovieGeometryLoftCapSource";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieSolidSurface } from "../../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometryViewLoftInputsOperations from "../../../operations/AutoMovieGeometryViewLoftInputsOperations";
import { prepareReliefJet1Station } from "../../loft/engineLoftReliefCompose/prepareReliefJet1Station";
import { constructionPhase } from "../../scalar-arithmetic/scalarArithmetic/constructionPhase";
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
  const scale: number = n / (2 * Math.PI);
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
        const hasLift: boolean = station.lift !== undefined;
        let hasBasis: boolean = false;
        let bw0: number = 0;
        let bw1: number = 0;
        let bw2: number = 0;
        let bw3: number = 0;
        let bd0: number = 0;
        let bd1: number = 0;
        let bd2: number = 0;
        let bd3: number = 0;
        let j0: number = 0;
        let j1: number = 0;
        let j2: number = 0;
        let j3: number = 0;
        if (source === undefined || hasLift) {
          hasBasis = true;
          const u: number = constructionPhase(t / (2 * Math.PI), 1) * n;
          const i: number = Math.min(n - 1, Math.floor(u));
          const f: number = u - i;
          const g: number = 1 - f;
          bw0 = (g * g * g) / 6;
          bw1 = (3 * f * f * f - 6 * f * f + 4) / 6;
          bw2 = (-3 * f * f * f + 3 * f * f + 3 * f + 1) / 6;
          bw3 = (f * f * f) / 6;
          bd0 = -(g * g) / 2;
          bd1 = (3 * f * f - 4 * f) / 2;
          bd2 = (-3 * f * f + 2 * f + 1) / 2;
          bd3 = (f * f) / 2;
          j0 = (i - 1 + n) % n;
          j1 = i % n;
          j2 = (i + 1) % n;
          j3 = (i + 2) % n;
        }
        let localP: readonly [number, number];
        let localS: readonly [number, number];
        let localT: readonly [number, number];
        if (source !== undefined) {
          localP = source.value.p;
          localS = source.value.s;
          localT = source.value.t;
        } else {
          const c: number[][] = station.controls!.c;
          const c0: readonly number[] = c[0]!;
          const c1: readonly number[] = c[1]!;
          const zj0: number = n + j0;
          const zj1: number = n + j1;
          const zj2: number = n + j2;
          const zj3: number = n + j3;
          const c0x0: number = c0[j0]!;
          const c0x1: number = c0[j1]!;
          const c0x2: number = c0[j2]!;
          const c0x3: number = c0[j3]!;
          const c0z0: number = c0[zj0]!;
          const c0z1: number = c0[zj1]!;
          const c0z2: number = c0[zj2]!;
          const c0z3: number = c0[zj3]!;
          localP = [
            bw0 * c0x0 + bw1 * c0x1 + bw2 * c0x2 + bw3 * c0x3,
            bw0 * c0z0 + bw1 * c0z1 + bw2 * c0z2 + bw3 * c0z3,
          ];
          localS = [
            bw0 * c1[j0]! + bw1 * c1[j1]! + bw2 * c1[j2]! + bw3 * c1[j3]!,
            bw0 * c1[zj0]! + bw1 * c1[zj1]! + bw2 * c1[zj2]! + bw3 * c1[zj3]!,
          ];
          localT = [
            (bd0 * c0x0 + bd1 * c0x1 + bd2 * c0x2 + bd3 * c0x3) * scale,
            (bd0 * c0z0 + bd1 * c0z1 + bd2 * c0z2 + bd3 * c0z3) * scale,
          ];
        }
        const jet: ISurfaceJet1 = loftWorldJet1(
          localP,
          localS,
          localT,
          f0,
          f1,
        );
        if (hasLift && hasBasis) {
          const liftPrepared: ILift = station.lift!;
          const lc0: readonly number[] = liftPrepared.c[0]!;
          const lc1: readonly number[] = liftPrepared.c[1]!;
          const lc00: number = lc0[j0]!;
          const lc01: number = lc0[j1]!;
          const lc02: number = lc0[j2]!;
          const lc03: number = lc0[j3]!;
          applyLiftFirstOrder(
            jet,
            liftPrepared.directions[0]!,
            liftPrepared.directions[1]!,
            bw0 * lc00 + bw1 * lc01 + bw2 * lc02 + bw3 * lc03,
            bw0 * lc1[j0]! + bw1 * lc1[j1]! + bw2 * lc1[j2]! + bw3 * lc1[j3]!,
            (bd0 * lc00 + bd1 * lc01 + bd2 * lc02 + bd3 * lc03) * scale,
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
