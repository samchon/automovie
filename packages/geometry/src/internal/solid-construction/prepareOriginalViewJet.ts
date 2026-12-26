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
import type { prepareStationReaders } from "../loft/prepareStationReaders";
import { readOriginalViewJetFrameRows } from "./readOriginalViewJetFrameRows";

const mapGeometryFailureReason = AutoMovieGeometryResultOperations.mapGeometryFailureReason;
const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const loftWorldJet = AutoMovieGeometryViewLoftInputsOperations.loftWorldJet;

/**
 * Bind the axis frame and native sampler to each admitted section.
 */
export function prepareOriginalViewJet(
  source: IAutoMovieLoftViewSource.ISource,
  axis: IAutoMovieAxis,
  bind: ReturnType<typeof prepareStationReaders>,
): (
  station: number,
  phase: number,
) => IAutoMovieResult<IAutoMovieSolidSurface.IJet, IAutoMovieGeometryError, null> {
  const lookupStation = bind(prepareStation, (entry) => entry.success);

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
