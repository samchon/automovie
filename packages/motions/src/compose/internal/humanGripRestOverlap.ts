import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/* Measure the shared proximal region of two adjacent neutral fingers. Only
 * the two first phalanges may overlap at their measured depth and extent.
 */
export function humanGripRestOverlap(
  neutral: IAutoMovieResolvedBones,
  moving: IAutoMovieCurlChainUntilContact.IChain,
  neighbour: IAutoMovieCurlChainUntilContact.IChain,
): IAutoMovieCurlChainUntilContact.IRestOverlap | undefined {
  const bone: AutoMovieHumanoidBone = moving.bones[0]!;
  const start: IAutoMovieVector3 =
    neutral[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
  const otherStart: IAutoMovieVector3 =
    neutral[AutoMovieEngineBoneIndex[neighbour.bones[0]!]]!.worldPosition;
  const sum: number = moving.radii[0]! + neighbour.radii[0]!;
  if (AutoMovieEngineVector3.distance(start, otherStart) >= sum)
    return undefined;

  const end: IAutoMovieVector3 =
    neutral[AutoMovieEngineBoneIndex[moving.bones[1]!]]!.worldPosition;
  const otherEnd: IAutoMovieVector3 =
    neutral[AutoMovieEngineBoneIndex[neighbour.bones[1]!]]!.worldPosition;
  return {
    bone,
    depth:
      sum -
      AutoMovieEngineMath.closestPointsBetweenSegments(
        start,
        end,
        otherStart,
        otherEnd,
      ).distance,
    chainShare: overlapShare(start, end, otherStart, otherEnd, sum),
    colliderShare: overlapShare(otherStart, otherEnd, start, end, sum),
  };
}

/* Distance to the other core is convex along this core. The fixed base is
 * inside its contact distance, so there is at most one exit to bracket.
 */
function overlapShare(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  otherFrom: IAutoMovieVector3,
  otherTo: IAutoMovieVector3,
  radius: number,
): number {
  const gap = (share: number): number => {
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
      from,
      to,
      share,
    );
    return (
      AutoMovieEngineMath.closestPointsBetweenSegments(
        point,
        point,
        otherFrom,
        otherTo,
      ).distance - radius
    );
  };
  const end: number = gap(1);
  return end <= 0
    ? 1
    : AutoMovieEngineMath.bracketedCrossing({
        f: gap,
        past: (gap: number): boolean => gap > 0,
        low: 0,
        high: 1,
        known: { low: gap(0), high: end },
        tolerance: 1e-9,
      }).high;
}
