import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IPlacedCore } from "./IPlacedCore";

/**
 * Distance up to which two placed solids touch. Parts laid on one another meet in one place
 * that each reaches through its own rounded coordinates.
 */
export function touchDistance(a: IPlacedCore, b: IPlacedCore): number {
  return weldDistance(Math.max(reachOf(a), reachOf(b)));
}

/** A distance from the origin that no point of a placed solid exceeds. */
function reachOf({ core: { centre, reach }, place }: IPlacedCore): number {
  return hypotBinary64(place[0]!, place[1]!, place[2]!) +
    hypotBinary64(centre[0]!, centre[1]!, centre[2]!) +
    reach;
}
