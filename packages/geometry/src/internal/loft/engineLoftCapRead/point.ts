import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftCapSource } from "../../../geometry/loft/IAutoMovieLoftCapSource";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import * as AutoMovieGeometryLoftCapSourceOperations from "../../../operations/AutoMovieGeometryLoftCapSourceOperations";
import * as AutoMovieGeometryLoftReliefComposeOperations from "../../../operations/AutoMovieGeometryLoftReliefComposeOperations";
import * as AutoMovieGeometryLoftSectionNativeOperations from "../../../operations/AutoMovieGeometryLoftSectionNativeOperations";
import * as AutoMovieGeometryLoftViewReadOperations from "../../../operations/AutoMovieGeometryLoftViewReadOperations";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySurfaceFrameOperations from "../../../operations/AutoMovieGeometrySurfaceFrameOperations";
import { phase as capPhase } from "./phase";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const place = AutoMovieGeometrySurfaceFrameOperations.place;
const capAt = AutoMovieGeometryLoftCapSourceOperations.at;
const prepareReliefPointStation = AutoMovieGeometryLoftReliefComposeOperations.prepareReliefPointStation;
const nativePoint = AutoMovieGeometryLoftSectionNativeOperations.point;
const values = AutoMovieGeometryLoftViewReadOperations.values;

/**
 * Prepare the point-only (`D0`) reader of a cap section at a station past the
 * layers.
 *
 * A station outside retained cap ownership succeeds with null.
 */
export function point(
  chain: IAutoMovieLoftChain,
  station: number,
): IAutoMovieResult<
  IAutoMovieLoftSectionNative.Reader<AutoMovieVector3Tuple> | null,
  IAutoMovieGeometryError,
  null
> {
  const owner: IAutoMovieLoftCapSource.ISource | null = capAt(chain, station);
  if (owner === null) return { success: true, value: null };
  const reliefs: readonly IAutoMovieLoftRelief[] = chain.reliefs ?? [];
  if (
    reliefs.some(
      (relief: IAutoMovieLoftRelief): boolean => relief.bearing !== undefined,
    )
  ) {
    const full: ReturnType<typeof capPhase> = capPhase(chain, station);
    if (!full.success) return full;
    if (full.value === null) return { ...full, value: null };
    const readPhase: NonNullable<typeof full.value> = full.value;
    return {
      ...full,
      value(
        phi: number,
      ): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
        const at: ReturnType<typeof readPhase> = readPhase(phi);
        return at.success ? { ...at, value: at.value.p } : at;
      },
    };
  }
  const result: IAutoMovieResult<
    IAutoMovieLoftViewRead.IValues,
    IAutoMovieGeometryError,
    null
  > = values(chain.nativeSource!.data, station);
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
  const local: ReturnType<typeof nativePoint> | null = collapsed
    ? null
    : nativePoint(inputs);
  if (local?.success === false) return local;
  const applyRelief: ReturnType<typeof prepareReliefPointStation> =
    prepareReliefPointStation(reliefs, station, collapsed);
  return {
    ...result,
    value(
      phi: number,
    ): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
      let p: [number, number, number];
      if (local === null) {
        p = [...owner.point];
      } else {
        const read: ReturnType<typeof local.value> = local.value(phi);
        if (!read.success) return read;
        p = place(frame, read.value[0], read.value[1]);
      }
      if (applyRelief === null) return { success: true, value: p };
      const relieved: ReturnType<typeof applyRelief> = applyRelief(p, phi);
      return relieved.success ? { ...relieved, value: p } : relieved;
    },
  };
}
