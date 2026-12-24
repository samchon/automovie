import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryLoftCapSource } from "../../../geometry/loft/AutoMovieGeometryLoftCapSource";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";
import type { IAutoMovieLoftSurfaceJet } from "../../../geometry/loft/IAutoMovieLoftSurfaceJet";
import type { IAutoMovieSolidSurface } from "../../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometryViewLoftInputsOperations from "../../../operations/AutoMovieGeometryViewLoftInputsOperations";
import { prepareReliefJetStation } from "../../loft/engineLoftReliefCompose/prepareReliefJetStation";
import type { IStation } from "./IStation";
import { fill } from "./fill";
import { lift } from "./lift";
import { section } from "./section";
import { stationOf } from "./stationOf";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const loftWorldJet = AutoMovieGeometryViewLoftInputsOperations.loftWorldJet;

/**
 * Prepare a station-scoped jet reader for a jet-carrying chain at station `s`.
 *
 * Resolves the station's section, frame, lift setup and active relief basis
 * once so sampling multiple phases along a ring reuses the station preparation
 * bit-identically with `at`.
 */
export function sampler(
  chain: IAutoMovieLoftChain,
  s: number,
): IAutoMovieResult<
  (
    t: number,
  ) => IAutoMovieResult<IAutoMovieLoftSurfaceJet, IAutoMovieGeometryError, null>,
  IAutoMovieGeometryError,
  null
> {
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
      value(
        t: number,
      ): IAutoMovieResult<
        IAutoMovieLoftSurfaceJet,
        IAutoMovieGeometryError,
        null
      > {
        const result: ReturnType<IAutoMovieSolidSurface["jet"]> = surface.jet(
          s,
          t,
        );
        if (!result.success) return result;
        const j: IAutoMovieSolidSurface.IJet = result.value;
        return {
          ...result,
          value: { p: j.p, s: j.u, t: j.v, ss: j.uu, st: j.uv, tt: j.vv },
        };
      },
    };
  }
  const prepared: ReturnType<typeof stationOf> = stationOf(chain, s);
  if (!prepared.success) return prepared;
  const station: IStation = prepared.value;
  const { f }: IStation = station;
  const n: number = chain.order;
  const applyRelief: ReturnType<typeof prepareReliefJetStation> =
    prepareReliefJetStation(chain.reliefs ?? [], s);
  const preparedWarnings: readonly IAutoMovieGeometryError[] | undefined =
    prepared.warnings;

  return {
    success: true,
    value(
      t: number,
    ): IAutoMovieResult<
      IAutoMovieLoftSurfaceJet,
      IAutoMovieGeometryError,
      null
    > {
      fill(station, n, t);
      const source: ReturnType<NonNullable<IStation["native"]>> | undefined =
        station.native?.(t);
      if (source?.success === false)
        return preparedWarnings === undefined
          ? source
          : {
              ...source,
              warnings: [...preparedWarnings, ...(source.warnings ?? [])],
            };
      const local: IAutoMovieLoftSectionJet =
        source?.value ?? section(station.controls!, n, t);
      const jet: IAutoMovieLoftSurfaceJet = loftWorldJet(local, f);

      if (station.lift !== undefined) lift(jet, station.lift, n, t);

      let result: IAutoMovieResult<
        IAutoMovieLoftSurfaceJet,
        IAutoMovieGeometryError,
        null
      >;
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
  };
}
