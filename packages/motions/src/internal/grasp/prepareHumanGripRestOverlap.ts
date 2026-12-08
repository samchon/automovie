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

/** Measure the shared proximal region of two adjacent neutral fingers. Only
 * the two first phalanges may overlap at their measured depth and extent.
 */
export function prepareHumanGripRestOverlap(
  moving: IAutoMovieCurlChainUntilContact.IChain,
  neighbour: IAutoMovieCurlChainUntilContact.IChain,
): (
  neutral: IAutoMovieResolvedBones,
) => IAutoMovieCurlChainUntilContact.IRestOverlap | undefined {
  const bone: AutoMovieHumanoidBone = moving.bones[0]!;
  const first: number = AutoMovieEngineBoneIndex[bone];
  const second: number = AutoMovieEngineBoneIndex[moving.bones[1]!];
  const otherFirst: number = AutoMovieEngineBoneIndex[neighbour.bones[0]!];
  const otherSecond: number = AutoMovieEngineBoneIndex[neighbour.bones[1]!];
  const sum: number = moving.radii[0]! + neighbour.radii[0]!;
  return (
    neutral: IAutoMovieResolvedBones,
  ): IAutoMovieCurlChainUntilContact.IRestOverlap | undefined => {
    const start: IAutoMovieVector3 = neutral[first]!.worldPosition;
    const otherStart: IAutoMovieVector3 = neutral[otherFirst]!.worldPosition;
    if (AutoMovieEngineVector3.distance(start, otherStart) >= sum)
      return undefined;

    const end: IAutoMovieVector3 = neutral[second]!.worldPosition;
    const otherEnd: IAutoMovieVector3 = neutral[otherSecond]!.worldPosition;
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
  };
}

/** Distance to the other core is convex along this core. The fixed base is
 * inside its contact distance, so there is at most one exit to bracket.
 */
function overlapShare(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  otherFrom: IAutoMovieVector3,
  otherTo: IAutoMovieVector3,
  radius: number,
): number {
  const gap: (along: number) => number = prepareGap(
    from,
    to,
    otherFrom,
    otherTo,
    radius,
  );
  const end: number = gap(1);
  return end <= 0
    ? 1
    : AutoMovieEngineMath.bracketedCrossing({
        f: gap,
        past: (distance: number): boolean => distance > 0,
        low: 0,
        high: 1,
        known: { low: gap(0), high: end },
        tolerance: 1e-9,
      }).high;
}

/** The distance of a point along one core to the other core, less the contact
 * distance.
 */
function prepareGap(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  otherFrom: IAutoMovieVector3,
  otherTo: IAutoMovieVector3,
  radius: number,
): (along: number) => number {
  const line: (along: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from, to);
  return (along: number): number => {
    const point: IAutoMovieVector3 = line(along);
    return (
      AutoMovieEngineMath.closestPointsBetweenSegments(
        point,
        point,
        otherFrom,
        otherTo,
      ).distance - radius
    );
  };
}
