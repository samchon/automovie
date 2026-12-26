import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryStationHermite } from "../../../geometry/curve/AutoMovieGeometryStationHermite";
import type { IAutoMovieLoftSectionBoundary } from "../../../geometry/loft/IAutoMovieLoftSectionBoundary";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";
import * as AutoMovieGeometryLoftSectionBoundaryOperations from "../../../operations/AutoMovieGeometryLoftSectionBoundaryOperations";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import { expBinary64 } from "../../binary64/binary64Operations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const admit = AutoMovieGeometryLoftSectionBoundaryOperations.admit;

/** Read a bridge's interpolated station values, returning endpoints exactly. */
export function values(
  bridge: IAutoMovieLoftSectionBoundary.IBridge,
  station: number,
): IAutoMovieResult<IAutoMovieLoftViewRead.IValues, IAutoMovieGeometryError, null> {
  const fault: string | null = admit(bridge, station);
  if (fault !== null) return refuseGeometry("surface", fault);
  const [a, b]: readonly [
    IAutoMovieLoftSectionBoundary.IEnd,
    IAutoMovieLoftSectionBoundary.IEnd,
  ] = bridge.ends;
  const endpoint: IAutoMovieLoftViewRead.IJets | null =
    station === a.station ? a.inputs : station === b.station ? b.inputs : null;
  if (endpoint !== null)
    return {
      success: true,
      value: {
        extents: endpoint.extents.map((
          jet: IAutoMovieViewSectionField.IStationJet,
        ): number => jet[0]),
        shoulders: endpoint.shoulders.map((
          jet: IAutoMovieViewSectionField.IStationJet,
        ): number => jet[0]),
      },
    };
  const H: number = b.station - a.station;
  const row: number[] = AutoMovieGeometryStationHermite.combine(
    bridge.controls[0],
    bridge.controls[1],
    AutoMovieGeometryStationHermite.weights(
      (station - a.station) / H,
      H,
      0,
      true,
    ),
  );
  const restored: number[] = row.map((v: number, q: number): number => {
    if (q < 4) return expBinary64(v);
    const t: number = expBinary64(-Math.abs(v));
    return v >= 0 ? 1 / (1 + t) : t / (1 + t);
  });
  if (
    !restored.every(
      (v: number, q: number): boolean => v > 0 && (q < 4 || v < 1),
    )
  )
    return refuseGeometry("surface", "The native continuation value overflows, underflows or reaches a shoulder boundary.");
  return {
    success: true,
    value: { extents: restored.slice(0, 4), shoulders: restored.slice(4) },
  };
}
