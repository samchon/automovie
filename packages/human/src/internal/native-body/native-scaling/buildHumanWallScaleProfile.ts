import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/body/surface/AutoMovieHumanNativeScaleProfile";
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
 * - Inserting a shoulder knot in the depth spline would force both depth
 *   derivatives to zero there. Keep the original depth spline throughout.
 *   Coincident calipers and shoulder pins must agree on breadth.
 */
export function buildHumanWallScaleProfile(
  sites: readonly (readonly [number, AutoMovieVector2Tuple])[],
  shoulderStationMm: number,
  shoulderBreadthRatio: number,
): AutoMovieHumanNativeScaleProfile.IScale {
  if (sites.length === 0)
    throw new Error("wall scale profile requires at least one caliper site");
  if (
    !Number.isFinite(shoulderStationMm) ||
    !Number.isFinite(shoulderBreadthRatio) ||
    shoulderBreadthRatio <= 0
  )
    throw new Error("Expected a finite shoulder station and positive breadth ratio.");
  for (const [s, pair] of sites)
    if (!Number.isFinite(s) || !pair.every(Number.isFinite))
      throw new Error("Expected finite wall stations and caliper ratios.");
  const depth: AutoMovieHumanNativeScaleProfile.IScale =
    humanNativeScaleProfileCreate(sites);
  const next: number = sites.findIndex(
    ([s]: readonly [number, AutoMovieVector2Tuple]): boolean =>
      s >= shoulderStationMm,
  );
  if (next >= 0 && sites[next]![0] === shoulderStationMm) {
    if (sites[next]![1][1] !== shoulderBreadthRatio)
      throw new Error("Shoulder and wall breadth pins conflict at one station.");
    return depth;
  }
  const index: number = next < 0 ? sites.length : next;
  const before: AutoMovieVector2Tuple = sites[Math.max(0, index - 1)]![1];
  const after: AutoMovieVector2Tuple = sites[Math.min(
    index,
    sites.length - 1,
  )]![1];
  if (before[1] === shoulderBreadthRatio && after[1] === shoulderBreadthRatio)
    return depth;
  const anchors: (readonly [number, AutoMovieVector2Tuple])[] = [...sites];
  anchors.splice(index, 0, [
    shoulderStationMm,
    [before[0], shoulderBreadthRatio],
  ]);
  const breadth: AutoMovieHumanNativeScaleProfile.IScale =
    humanNativeScaleProfileCreate(anchors);
  if (before[0] === after[0]) return breadth;

  // Only the split interval needs the original depth. On either side the
  // same polynomial and the same breakpoints already live in both profiles.
  const start: number = sites[index - 1]![0];
  const end: number = sites[index]![0];
  function read(station: number): AutoMovieVector2Tuple {
    const value: AutoMovieVector2Tuple = breadth(station);
    if (station > start && station < end) value[0] = depth(station)[0];
    return value;
  }
  function jet(station: number): AutoMovieHumanNativeScaleProfile.IJet {
    const value: AutoMovieHumanNativeScaleProfile.IJet = breadth.jet(station);
    if (station > start && station < end) {
      const source: AutoMovieHumanNativeScaleProfile.IJet = depth.jet(station);
      value.value[0] = source.value[0];
      value.first[0] = source.first[0];
      value.second[0] = source.second[0];
    }
    return value;
  }
  return Object.assign(read, { jet, breaks: breadth.breaks, constant: null });
}
