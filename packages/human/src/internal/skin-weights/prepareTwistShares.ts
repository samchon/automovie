import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanHelper } from "../skin-rig/IHumanHelper";

/**
 * Prepare how the twist helpers of each segment share the skin of its bone.
 *
 * The skin between two helpers follows both, each by how near it lies to it along the
 * segment, and the skin beyond the first or the last helper follows that one. The helpers
 * together turn as the bone does, less the twist that each hands on.
 *
 * @param rest The resolved bones of the rest pose.
 * @param helpers The skeleton's helpers. One without `segmentTwist` shares nothing.
 * @returns For each bone with twist helpers, the reader of their shares at a place in
 *   metres: one or two helpers, whose shares add up to one.
 */
export function prepareTwistShares(
  rest: readonly IAutoMovieResolvedBone[],
  helpers: readonly IHumanHelper[],
): ReadonlyMap<string, (place: IAutoMovieVector3) => readonly ITwistShare[]> {
  const segments: Map<string, IStation[]> = new Map();
  for (const { bone, parent, rest: { translation }, segmentTwist } of helpers) {
    if (!segmentTwist) continue;
    const stations: IStation[] = segments.get(parent) ?? [];
    stations.push({ bone, translation, fraction: segmentTwist.fraction });
    segments.set(parent, stations);
  }
  return new Map(
    rest.flatMap(({ bone, worldPosition, worldRotation }) => {
      const stations: IStation[] | undefined = segments
        .get(bone)
        ?.sort((a, b) => a.fraction - b.fraction);
      if (stations === undefined) return [];
      const last: IStation = stations.at(-1)!;
      const reach: IAutoMovieVector3 = Q.rotateVector(
        worldRotation,
        last.translation,
      );
      // The fraction at a place is its share of the way to the last helper, in fractions.
      const square: number = V.dot(reach, reach);
      return [[bone, (place): readonly ITwistShare[] => {
        const along: number = square === 0
          ? 0
          : (V.dot(V.subtract(place, worldPosition), reach) / square) * last.fraction;
        const next: number = stations.findIndex(({ fraction }) => fraction > along);
        if (next === -1) return [{ bone: last.bone, share: 1 }];
        const after: IStation = stations[next]!;
        const before: IStation | undefined = stations[next - 1];
        if (before === undefined) return [{ bone: after.bone, share: 1 }];
        const share: number =
          (along - before.fraction) / (after.fraction - before.fraction);
        return [
          { bone: before.bone, share: 1 - share },
          { bone: after.bone, share },
        ];
      }] satisfies [string, (place: IAutoMovieVector3) => readonly ITwistShare[]]];
    }),
  );
}

/** The share of a bone's skin that one of its helpers takes. */
interface ITwistShare {
  readonly bone: string;
  readonly share: number;
}

/** A helper's place along its segment. */
interface IStation {
  readonly bone: string;
  readonly translation: IAutoMovieVector3;
  readonly fraction: number;
}
