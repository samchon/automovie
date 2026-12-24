import { AutoMovieGeometryRigRoomOperations as Room } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
} from "@automovie/interface";

import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import { boundFaults } from "./boundFaults";

/**
 * Compare a coordinate with what a coupling of any law gives it.
 *
 * @param stretch The coordinate and then its leaders in their order.
 * @param tolerance Greatest difference of two values of the coordinate that are one.
 * @param shortest Length below which a part is not cut any more, seconds.
 */
export function ledFaults(
  rig: IAutoMovieResolvedRig,
  { coupling, follower, leaders }: ILedCoordinate,
  stretch: IJointStretch,
  tolerance: number,
  shortest: number,
): readonly IFault[] {
  const [from, to]: readonly [Float64Array, Float64Array] = [
    new Float64Array(rig.coordinates.length),
    new Float64Array(rig.coordinates.length),
  ];
  return boundFaults(
    stretch,
    { least: 0, most: 0, tolerance, unit: rig.coordinates[follower]!.unit },
    shortest,
    ([own, ...others]): IAutoMovieRigRange => {
      for (const [slot, { least, most }] of others.entries())
        [from[leaders[slot]!], to[leaders[slot]!]] = [least, most];
      const given: Room.IRigFollowBounds = Room.boundsOf(rig, coupling, follower, from, to)!;
      return { least: own!.least - given.most, most: own!.most - given.least };
    },
  );
}
