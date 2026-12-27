import type { IAutoMovieQuaternion } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations";
import { ARC_COMPONENTS } from "./ARC_COMPONENTS";

/** Outward displacement bound for the sampled arc at a given reach. */
export function arcError(rotation: IAutoMovieQuaternion, reach: number): number {
  if (!(ARC_COMPONENTS in rotation) || reach === 0) return 0;
  return reach === Infinity ? Infinity : adjacentFloat64(reach / Number(1n << 107n), true);
}
