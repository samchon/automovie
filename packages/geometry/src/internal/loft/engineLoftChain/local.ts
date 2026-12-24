import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import * as AutoMovieGeometryLoftChainSamplingOperations from "../../../operations/AutoMovieGeometryLoftChainSamplingOperations";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySurfaceFrameOperations from "../../../operations/AutoMovieGeometrySurfaceFrameOperations";

const readGeometryFailureReason = AutoMovieGeometryResultOperations.readGeometryFailureReason;
const frameLocal = AutoMovieGeometrySurfaceFrameOperations.local;
const readLoftChainFrame = AutoMovieGeometryLoftChainSamplingOperations.readLoftChainFrame;

/** Express world points in the section frame at a station. */
export function local(
  chain: IAutoMovieLoftChain,
  s: number,
  points: readonly (readonly [number, number, number])[],
): [number, number][] {
  const frame = readLoftChainFrame(chain, s);
  if (!frame.success) throw new Error(readGeometryFailureReason(frame));
  const f = frame.value;
  return points.map((p: readonly [number, number, number]): [number, number] =>
    frameLocal(f, p),
  );
}
