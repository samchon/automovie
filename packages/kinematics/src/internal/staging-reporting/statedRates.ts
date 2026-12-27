import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { channelOf } from "../joint-keeping/channelOf";
import { coordinateFreedomOf } from "../motion-measuring/coordinateFreedomOf";

/** The limits of the speed and of the acceleration that a rig states for a coordinate. */
export function statedRates(
  rig: IAutoMovieResolvedRig,
  coordinate: number,
): { readonly speed?: number; readonly acceleration?: number } {
  return channelOf(rig, coordinate) ??
    coordinateFreedomOf(rig, coordinate) ??
    {};
}
