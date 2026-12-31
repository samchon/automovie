import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import { boundFaults } from "./boundFaults";

/**
 * Compare a coordinate with what a coupling of any law gives it.
 *
 * @param stretch The coordinate and then its leaders in their order.
 * @param tolerance Greatest difference of two values of the coordinate that are one.
 */
export function ledFaults(
  rig: IAutoMovieResolvedRig,
  { coupling, follower, leaders }: ILedCoordinate,
  stretch: IJointStretch,
  tolerance: number,
): readonly IFault[] {
  const values: Float64Array = new Float64Array(rig.coordinates.length);
  return boundFaults(
    stretch,
    { least: 0, most: 0, tolerance, unit: rig.coordinates[follower]!.unit },
    ([own, ...others]): number => {
      for (const [slot, value] of others.entries())
        values[leaders[slot]!] = value;
      return own! - AutoMovieGeometryRigRoomOperations.boundsOf(rig, coupling, follower, values, values)!.most;
    },
  );
}
