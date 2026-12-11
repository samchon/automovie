import type {
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { normal } from "../../surface-frame/engineLoftFrame/normal";
import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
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
): [number, number, number] {
  const [x, z]: [number, number] = center(
    chain,
    readLoftChainCoefficients(chain, s),
  );
  const frame = readLoftChainFrame(chain, s);
  if (!frame.success) throw new Error(readGeometryFailureReason(frame));
  const f = frame.value;
  const p: [number, number, number] = place(f, x, z);

  // The mean lift over uniform phase is the control-value mean, as for
  // the in-plane centroid.
  const l: number[] | null = readLoftChainLift(chain, s);
  if (l === null) return p;
  const h: number =
    l.reduce((sum: number, v: number): number => sum + v, 0) / l.length;
  const n: [number, number, number] = normal(f);
  return [p[0] + h * n[0], p[1] + h * n[1], p[2] + h * n[2]];
}
