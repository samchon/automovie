import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigFreedom,
} from "@automovie/interface";

import { coordinateFreedom } from "../least-work/coordinateFreedom";

/** What the declared rig states of a coordinate, or `null` for a channel. */
export function freedomOf(
  rig: IAutoMovieResolvedRig,
  coordinate: number,
): IAutoMovieRigFreedom | null {
  const { link, motion } = rig.coordinates[coordinate]!;
  const owner = rig.links[link];
  if (motion === "channel" || !owner || !rig.rig.joints || !(owner.joint in rig.rig.joints))
    return null;
  return coordinateFreedom(rig, coordinate);
}
