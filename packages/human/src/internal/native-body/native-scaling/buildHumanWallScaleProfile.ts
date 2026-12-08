import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { humanNativeScaleProfileCreate } from "../../shape-curves/native-scale-profile/humanNativeScaleProfileCreate";

/**
 * Build the trunk wall directional tissue scale profile `(depthRatio, breadthRatio)`
 * as a `C^2` function of trunk station, pinning the lateral breadth at the
 * glenohumeral joint station to the skeletal shoulder-girdle breadth ratio
 * while retaining the interpolated anteroposterior chest depth ratio.
 *
 * Scientific and anatomical basis (`Source` + `Derived`):
 * - MakeHuman's weight targets show trunk lateral width at the glenohumeral
 *   height moves only 0.3 to 0.8% across extreme weight changes versus 4.5 to
 *   6% at the chest wall (`Source`: MakeHuman weight targets; no free
 *   coefficient). Hence breadth at the shoulder station is driven by the
 *   skeletal joint-centre ratio `shoulderBreadthRatio`, not chest soft tissue.
 * - Refuses empty site arrays or non-positive `shoulderBreadthRatio`.
 */
export function buildHumanWallScaleProfile(
  sites: readonly (readonly [number, AutoMovieVector2Tuple])[],
  shoulderStationMm: number,
  shoulderBreadthRatio: number,
): (station: number) => AutoMovieVector2Tuple {
  if (sites.length === 0)
    throw new Error("wall scale profile requires at least one caliper site");
  if (!(shoulderBreadthRatio > 0))
    throw new Error("wall scale profile requires positive shoulderBreadthRatio");
  const baseProfile: (station: number) => AutoMovieVector2Tuple =
    humanNativeScaleProfileCreate(sites);
  const shoulderDepthRatio: number = baseProfile(shoulderStationMm)[0];
  const shoulderEntry: readonly [number, AutoMovieVector2Tuple] = [
    shoulderStationMm,
    [shoulderDepthRatio, shoulderBreadthRatio],
  ];
  const merged: (readonly [number, AutoMovieVector2Tuple])[] = [
    ...sites,
    shoulderEntry,
  ];
  merged.sort(
    (
      p: readonly [number, AutoMovieVector2Tuple],
      q: readonly [number, AutoMovieVector2Tuple],
    ): number => p[0] - q[0],
  );
  return humanNativeScaleProfileCreate(merged);
}
