import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import * as AutoMovieGeometryLoftChainSamplingOperations from "../../../operations/AutoMovieGeometryLoftChainSamplingOperations";
import * as AutoMovieGeometrySurfaceFrameOperations from "../../../operations/AutoMovieGeometrySurfaceFrameOperations";
import { center } from "./center";

const normal = AutoMovieGeometrySurfaceFrameOperations.normal;
const place = AutoMovieGeometrySurfaceFrameOperations.place;
const admitLayerStation = AutoMovieGeometryLoftChainSamplingOperations.admitLayerStation;
const locateLayerBracket = AutoMovieGeometryLoftChainSamplingOperations.locateLayerBracket;
const readLoftChainCoefficients = AutoMovieGeometryLoftChainSamplingOperations.readLoftChainCoefficients;
const readLoftChainFrame = AutoMovieGeometryLoftChainSamplingOperations.readLoftChainFrame;
const readLoftChainLift = AutoMovieGeometryLoftChainSamplingOperations.readLoftChainLift;

/**
 * Read the chain's axis point at a station.
 *
 * The section centre is placed in the station frame and lifted along its normal
 * by the mean lift.
 */
export function placement(
  chain: IAutoMovieLoftChain,
  station: number,
): IAutoMovieResult<IAutoMovieLoftChain.IPlacement, IAutoMovieGeometryError, null> {
  // A retained cap has a frame but no principal coefficient span. Admit
  // that shared domain before any frame, coefficient or lift evaluation.
  const admitted: ReturnType<typeof admitLayerStation> = admitLayerStation(
    chain,
    station,
  );
  if (!admitted.success) return admitted;
  const s: number = admitted.value;
  const bracket: [number, number] = locateLayerBracket(chain.layers, s);
  const frame: ReturnType<typeof readLoftChainFrame> = readLoftChainFrame(
    chain,
    s,
    bracket,
  );
  if (!frame.success) return frame;
  const [x, z]: [number, number] = center(
    chain,
    readLoftChainCoefficients(chain, s, bracket),
  );
  const f: IAutoMovieLoftSectionFrame = frame.value;
  const p: [number, number, number] = place(f, x, z);

  // The mean lift over uniform phase is the control-value mean, as for
  // the in-plane centroid.
  const l: number[] | null = readLoftChainLift(chain, s, bracket);
  if (l === null) return { ...frame, value: { frame: f, axis: p } };
  const h: number =
    l.reduce((sum: number, v: number): number => sum + v, 0) / l.length;
  const n: [number, number, number] = normal(f);
  return {
    ...frame,
    value: {
      frame: f,
      axis: [p[0] + h * n[0], p[1] + h * n[1], p[2] + h * n[2]],
    },
  };
}
