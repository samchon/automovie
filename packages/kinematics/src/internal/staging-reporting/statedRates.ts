import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { coordinateFreedomOf } from "../motion-measuring/coordinateFreedomOf";

/** The limits of the speed and of the acceleration that a rig states for a coordinate. */
export function statedRates(
  rig: IAutoMovieResolvedRig,
  coordinate: number,
): { readonly speed?: number; readonly acceleration?: number } {
  const { link, of } = rig.coordinates[coordinate]!;
  return (link < 0 ? rig.rig.channels?.find(({ id }) => id === of) : coordinateFreedomOf(rig, coordinate)) ??
    {};
}
