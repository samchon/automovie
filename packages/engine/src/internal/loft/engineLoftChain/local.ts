import type { IAutoMovieLoftChain, IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { local as frameLocal } from "../../surface-frame/engineLoftFrame/local";
import { readLoftChainFrame } from "../loftChainSampling/readLoftChainFrame";

/** Express world points in the section frame at a station. */
export function local(
  chain: IAutoMovieLoftChain,
  s: number,
  points: readonly (readonly [number, number, number])[],
): [number, number][] {
  const f: IAutoMovieLoftSectionFrame = readLoftChainFrame(chain, s);
  return points.map(
    (p: readonly [number, number, number]): [number, number] =>
      frameLocal(f, p),
  );
}
