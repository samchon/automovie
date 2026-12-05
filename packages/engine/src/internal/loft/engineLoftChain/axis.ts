import type { IAutoMovieLoftChain, IAutoMovieLoftSectionFrame } from "@automovie/interface";
import { AutoMovieEngineLoftFrame } from "../../../geometry/AutoMovieEngineLoftFrame";

import { coefficients } from "./coefficients";
import { lift } from "./lift";
import { frame } from "./frame";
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
  const [x, z]: [number, number] = center(chain, coefficients(chain, s));
  const f: IAutoMovieLoftSectionFrame = frame(chain, s);
  const p: [number, number, number] = AutoMovieEngineLoftFrame.place(f, x, z);

  // The mean lift over uniform phase is the control-value mean, as for
  // the in-plane centroid.
  const l: number[] | null = lift(chain, s);
  if (l === null) return p;
  const h: number =
    l.reduce((sum: number, v: number): number => sum + v, 0) / l.length;
  const n: [number, number, number] = AutoMovieEngineLoftFrame.normal(f);
  return [p[0] + h * n[0], p[1] + h * n[1], p[2] + h * n[2]];
}
