import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieAxis } from "../../geometry/curve/IAutoMovieAxis";
import { AutoMovieGeometryLoftSectionNative } from "../../geometry/loft/AutoMovieGeometryLoftSectionNative";
import { AutoMovieGeometryLoftViewRead } from "../../geometry/loft/AutoMovieGeometryLoftViewRead";
import type { IAutoMovieLoftSectionJet } from "../../geometry/loft/IAutoMovieLoftSectionJet";
import type { IAutoMovieLoftSectionNative } from "../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftSurfaceJet } from "../../geometry/loft/IAutoMovieLoftSurfaceJet";
import type { IAutoMovieLoftViewRead } from "../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieLoftViewSource } from "../../geometry/loft/IAutoMovieLoftViewSource";
import type { IAutoMovieViewAxisJet } from "../../geometry/loft/IAutoMovieViewAxisJet";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometryViewLoftInputsOperations from "../../operations/AutoMovieGeometryViewLoftInputsOperations";
import { readOriginalViewJetFrameRows } from "./readOriginalViewJetFrameRows";

const mapGeometryFailureReason = AutoMovieGeometryResultOperations.mapGeometryFailureReason;
const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const loftWorldJet = AutoMovieGeometryViewLoftInputsOperations.loftWorldJet;

/**
 * Bind an immutable original source and axis to a world jet reader that caches
 * station-level view reads, axis frames, and native section samplers across
 * phase queries at the same station.
 */
export function prepareOriginalViewJet(
  source: IAutoMovieLoftViewSource.ISource,
  axis: IAutoMovieAxis,
): (
  station: number,
  phase: number,
) => IAutoMovieResult<IAutoMovieSolidSurface.IJet, IAutoMovieGeometryError, null> {
  const cachedStations: number[] = [];
  const cachedEntries: IAutoMovieResult<
    IPreparedOriginalViewStation,
    IAutoMovieGeometryError,
    null
  >[] = [];

  function prepareStation(
    station: number,
  ): IAutoMovieResult<
    IPreparedOriginalViewStation,
    IAutoMovieGeometryError,
    null
  > {
    const readAxis: IAutoMovieAxis["jet"] = axis.jet;
    if (readAxis === undefined)
      return refuseGeometry(
        "construction",
        "Original view world2 requires actual axis2, not frame values alone.",
      );
    const inputs: IAutoMovieResult<
      IAutoMovieLoftViewRead.IJets,
      IAutoMovieGeometryError,
      null
    > = AutoMovieGeometryLoftViewRead.jets(source, station);
    if (!inputs.success)
      return mapGeometryFailureReason(
        inputs,
        (reason: string): string => `Original view world2: ${reason}`,
      );
    const frame: IAutoMovieViewAxisJet.IJet | null = readAxis.call(
      axis,
      station,
    );
    if (frame === null)
      return refuseGeometry(
        "construction",
        `Original view world2 has no axis2 at station ${station} mm.`,
      );
    const rows: number[][] = readOriginalViewJetFrameRows(frame);
    const sampler: ReturnType<typeof AutoMovieGeometryLoftSectionNative.jet> =
      AutoMovieGeometryLoftSectionNative.jet(inputs.value);
    if (!sampler.success)
      return mapGeometryFailureReason(
        sampler,
        (reason: string): string => `Original view world2: ${reason}`,
      );
    return {
      success: true,
      value: {
        rows,
        sampler: sampler.value,
      },
    };
  }

  function lookupStation(
    station: number,
  ): IAutoMovieResult<
    IPreparedOriginalViewStation,
    IAutoMovieGeometryError,
    null
  > {
    const count: number = cachedStations.length;
    if (count > 0 && Object.is(station, cachedStations[count - 1]))
      return cachedEntries[count - 1]!;
    for (let i: number = count - 2; i >= 0; --i) {
      if (Object.is(station, cachedStations[i])) {
        const hitStation: number = cachedStations[i]!;
        const hitEntry: IAutoMovieResult<
          IPreparedOriginalViewStation,
          IAutoMovieGeometryError,
          null
        > = cachedEntries[i]!;
        for (let j: number = i; j < count - 1; ++j) {
          cachedStations[j] = cachedStations[j + 1]!;
          cachedEntries[j] = cachedEntries[j + 1]!;
        }
        cachedStations[count - 1] = hitStation;
        cachedEntries[count - 1] = hitEntry;
        return hitEntry;
      }
    }
    const created: IAutoMovieResult<
      IPreparedOriginalViewStation,
      IAutoMovieGeometryError,
      null
    > = prepareStation(station);
    if (!created.success) return created;
    if (count < STATION_CACHE_LIMIT) {
      cachedStations.push(station);
      cachedEntries.push(created);
    } else {
      for (let j: number = 0; j < STATION_CACHE_LIMIT - 1; ++j) {
        cachedStations[j] = cachedStations[j + 1]!;
        cachedEntries[j] = cachedEntries[j + 1]!;
      }
      cachedStations[STATION_CACHE_LIMIT - 1] = station;
      cachedEntries[STATION_CACHE_LIMIT - 1] = created;
    }
    return created;
  }

  return (
    station: number,
    phase: number,
  ): IAutoMovieResult<
    IAutoMovieSolidSurface.IJet,
    IAutoMovieGeometryError,
    null
  > => {
    const prepared: IAutoMovieResult<
      IPreparedOriginalViewStation,
      IAutoMovieGeometryError,
      null
    > = lookupStation(station);
    if (!prepared.success) return prepared;
    const local: ReturnType<
      IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionJet>
    > = prepared.value.sampler(phase);
    if (!local.success)
      return mapGeometryFailureReason(
        local,
        (reason: string): string => `Original view world2: ${reason}`,
      );
    const world: IAutoMovieLoftSurfaceJet = loftWorldJet(
      local.value,
      prepared.value.rows,
    );
    return {
      success: true,
      value: {
        p: world.p,
        u: world.s,
        v: world.t,
        uu: world.ss,
        uv: world.st,
        vv: world.tt,
      },
    };
  };
}

interface IPreparedOriginalViewStation {
  readonly rows: number[][];
  readonly sampler: IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionJet>;
}

const STATION_CACHE_LIMIT: number = 8;
