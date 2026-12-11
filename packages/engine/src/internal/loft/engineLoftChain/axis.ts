import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieResult,
} from "@automovie/interface";

import { normal } from "../../surface-frame/engineLoftFrame/normal";
import { place } from "../../surface-frame/engineLoftFrame/place";
import { readLoftChainCoefficients } from "../loftChainSampling/readLoftChainCoefficients";
import { readLoftChainFrame } from "../loftChainSampling/readLoftChainFrame";
import { readLoftChainLift } from "../loftChainSampling/readLoftChainLift";
import { center } from "./center";

/**
 * Read the chain's axis point at a station.
 *
 * The section centre is placed in the station frame and lifted along its normal
 * by the mean lift.
 */
export function axis(
  chain: IAutoMovieLoftChain,
  s: number,
): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
  const frame = readLoftChainFrame(chain, s);
  if (!frame.success) return frame;
  const [x, z]: [number, number] = center(
    chain,
    readLoftChainCoefficients(chain, s),
  );
  const f = frame.value;
  const p: [number, number, number] = place(f, x, z);

  // The mean lift over uniform phase is the control-value mean, as for
  // the in-plane centroid.
  const l: number[] | null = readLoftChainLift(chain, s);
  if (l === null) return { success: true, value: p };
  const h: number =
    l.reduce((sum: number, v: number): number => sum + v, 0) / l.length;
  const n: [number, number, number] = normal(f);
  return {
    success: true,
    value: [p[0] + h * n[0], p[1] + h * n[1], p[2] + h * n[2]],
  };
}
