import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftCapSource } from "../../../geometry/loft/IAutoMovieLoftCapSource";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftPhaseReading } from "../../../geometry/loft/IAutoMovieLoftPhaseReading";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import * as AutoMovieGeometryLoftCapSourceOperations from "../../../operations/AutoMovieGeometryLoftCapSourceOperations";
import * as AutoMovieGeometryLoftViewReadOperations from "../../../operations/AutoMovieGeometryLoftViewReadOperations";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySurfaceFrameOperations from "../../../operations/AutoMovieGeometrySurfaceFrameOperations";
import { prepareReliefPhaseStation } from "../engineLoftReliefCompose/prepareReliefPhaseStation";
import { phase as nativePhase } from "../engineLoftSectionNative/phase";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const place = AutoMovieGeometrySurfaceFrameOperations.place;
const capAt = AutoMovieGeometryLoftCapSourceOperations.at;
const values = AutoMovieGeometryLoftViewReadOperations.values;

/**
 * Prepare the phase reader of a cap section at a station past the layers.
 *
 * A station outside retained cap ownership succeeds with null.
 */
export function phase(
  chain: IAutoMovieLoftChain,
  station: number,
): IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftPhaseReading> | null, IAutoMovieGeometryError, null> {
  const owner: IAutoMovieLoftCapSource.ISource | null =
    capAt(chain, station);
  if (owner === null) return { success: true, value: null };
  const result: IAutoMovieResult<IAutoMovieLoftViewRead.IValues, IAutoMovieGeometryError, null> =
    values(chain.nativeSource!.data, station);
  if (!result.success) return result;
  const inputs: IAutoMovieLoftViewRead.IValues = result.value;
  const frame: IAutoMovieLoftSectionFrame = owner.axis.at(station);
  const collapsed: boolean =
    station === owner.station &&
    inputs.extents.every((x: number): boolean => x === 0);
  if (
    station === owner.station &&
    (!collapsed ||
      frame.origin.some(
        (x: number, k: number): boolean => x !== owner.point[k],
      ))
  )
    return refuseGeometry(
      "surface",
      "The original cap tip differs from its actual collapsed source.",
      { path: "$input.station", value: station },
    );
  const local: ReturnType<typeof nativePhase> | null =
    collapsed ? null : nativePhase(inputs);
  if (local?.success === false) return local;
  const applyRelief: ReturnType<typeof prepareReliefPhaseStation> =
    prepareReliefPhaseStation(chain.reliefs ?? [], station, collapsed);
  return { ...result, value(
    phi: number,
  ): IAutoMovieResult<IAutoMovieLoftPhaseReading, IAutoMovieGeometryError, null> {
    let p: [number, number, number];
    let t: [number, number, number];
    if (local === null) {
      p = [...owner.point];
      t = [0, 0, 0];
    } else {
      const read: ReturnType<typeof local.value> = local.value(phi);
      if (!read.success) return read;
      const at = read.value;
      p = place(frame, at.p[0], at.p[1]);
      t = [
        at.t[0] * frame.u[0] + at.t[1] * frame.v[0],
        at.t[0] * frame.u[1] + at.t[1] * frame.v[1],
        at.t[0] * frame.u[2] + at.t[1] * frame.v[2],
      ];
    }
    if (applyRelief === null) return { success: true, value: { p, t } };
    const relieved: ReturnType<NonNullable<typeof applyRelief>> = applyRelief({ p, t }, phi);
    return relieved.success ? { ...relieved, value: { p, t } } : relieved;
  } };
}
