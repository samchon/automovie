import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

/** A support must rest even if its contact bears no weight. Transported props belong to custody. */
export function admitStationary(
  { performer, entry, interval }: Reader.IAction,
  contacts: readonly Reader.IContact[],
  station?: (
    id: string,
    site: string | undefined,
    until: number,
  ) => Frame | undefined,
) {
  for (const { performer: owner, start, end, kind, support, part } of contacts) {
    if (owner !== performer || !(start < entry && entry <= end) ||
        kind === "strike" || support.kind === "ground" ||
        (kind === "grip" &&
          support.kind === "prop" &&
          support.carries !== false)) continue;
    if (support.kind !== "prop" || support.followDisplayedHand || support.materialParticle !== undefined ||
        !station?.(support.subject, support.point, interval.end))
      return motionFailure("motion.entry", "base", part, "a fixed support throughout the action",
        "The support is moving or has no stationary placement.", ["require", "stationary"]);
  }
  return null;
}
