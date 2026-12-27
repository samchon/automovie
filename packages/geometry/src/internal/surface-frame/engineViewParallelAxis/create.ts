import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import type { IAutoMovieViewParallelAxis } from "../../../geometry/loft/IAutoMovieViewParallelAxis";
import { AutoMovieGeometryViewAxisJet } from "../../../geometry/surface/AutoMovieGeometryViewAxisJet";
import { AutoMovieGeometryViewOutline } from "../../../geometry/surface/AutoMovieGeometryViewOutline";
import { AutoMovieGeometryViewOutlineRead } from "../../../geometry/surface/AutoMovieGeometryViewOutlineRead";
import { AutoMovieGeometryViewParameter } from "../../../geometry/surface/AutoMovieGeometryViewParameter";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import { mapGeometryFailureReason } from "../../geometry-result/mapGeometryFailureReason";
import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";

/** Admit fixed planes and their coordinate curves. */
export function create(
  origin: IAutoMovieViewParallelAxis.IOrigin,
  u: AutoMovieVector3Tuple,
  v: AutoMovieVector3Tuple,
): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
  const U: AutoMovieVector3Tuple = [...u];
  const V: AutoMovieVector3Tuple = [...v];
  const tolerance: number = 64 * Number.EPSILON;
  const normU: number = hypotBinary64(U[0], U[1], U[2]);
  const normV: number = hypotBinary64(V[0], V[1], V[2]);
  // Check unit lengths first so products in the dot cannot overflow.
  if (Math.abs(normU - 1) > tolerance || Math.abs(normV - 1) > tolerance)
    return refuseGeometry("surface", "parallel chart directions must be unit and perpendicular");
  const dotUV: number = U[0] * V[0] + U[1] * V[1] + U[2] * V[2];
  if (Math.abs(dotUV) > tolerance)
    return refuseGeometry("surface", "parallel chart directions must be unit and perpendicular");
  const curves: IAutoMovieViewOutline.IOutline[] = [];
  for (const coordinate of ["x", "y", "z"] as const) {
    const source: IAutoMovieViewOutline.IResult =
      AutoMovieGeometryViewOutline.create(origin[coordinate]);
    if (!source.success)
      return mapGeometryFailureReason(source, (reason) => `parallel origin ${coordinate}: ${reason}`);
    curves.push(source.value);
  }
  function at(station: number): IAutoMovieLoftSectionFrame {
    const point: AutoMovieVector3Tuple = [0, 0, 0];
    for (let c: number = 0; c < 3; c++) {
      const value: IAutoMovieResult<number, IAutoMovieGeometryError, null> =
        AutoMovieGeometryViewOutlineRead.value(curves[c]!, station);
      if (!value.success)
        throw new Error(`parallel origin ${c}: ${readGeometryFailureReason(value)}`);
      point[c] = value.value;
    }
    return { origin: point, u: [...U], v: [...V] };
  }
  const value: IAutoMovieViewAxis.IAxis = {
    at,
    jet: (
      station: number,
      parameter?: IAutoMovieConstructionOutlineParameter,
    ): IAutoMovieViewAxisJet.IJet | null => {
      const point: AutoMovieVector3Tuple = [0, 0, 0];
      const first: AutoMovieVector3Tuple = [0, 0, 0];
      const second: AutoMovieVector3Tuple = [0, 0, 0];
      for (let c: number = 0; c < 3; c++) {
        const result: IAutoMovieResult<IAutoMovieViewOutline.IReading, IAutoMovieGeometryError, null> =
          AutoMovieGeometryViewOutlineRead.at(curves[c]!, station);
        if (!result.success) {
          const value: IAutoMovieResult<number, IAutoMovieGeometryError, null> =
            AutoMovieGeometryViewOutlineRead.value(curves[c]!, station);
          if (!value.success)
            throw new Error(`parallel origin ${c}: ${readGeometryFailureReason(value)}`);
          return null;
        }
        const reading: IAutoMovieViewOutline.IReading = result.value;
        const transfer: [number, number] | null =
          AutoMovieGeometryViewParameter.transferJet(
            curves[c]!.parameter,
            parameter,
            station,
          );
        if (transfer === null) return null;
        point[c] = reading.value;
        first[c] = reading.parameterJet[0] * transfer[0];
        second[c] =
          reading.parameterJet[1] * transfer[0] * transfer[0] +
          reading.parameterJet[0] * transfer[1];
      }
      return AutoMovieGeometryViewAxisJet.fixed(
        { origin: point, u: [...U], v: [...V] },
        first,
        second,
      );
    },
  };
  return { success: true, value };
}
