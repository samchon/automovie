import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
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
 * @param slots Target palette for direct weight writes.
 * @returns For each bone with twist helpers, the reader of their shares at a place in
 *   metres: one or two helpers, whose shares add up to one.
 */
export function prepareTwistShares(
  rest: readonly IAutoMovieResolvedBone[],
  helpers: readonly IHumanHelper[],
  slots?: ReadonlyMap<string, number>,
): ReadonlyMap<string, IReader> {
  const segments: Map<string, IStation[]> = new Map();
  for (const { bone, parent, rest: { translation }, segmentTwist } of helpers) {
    if (!segmentTwist) continue;
    const stations: IStation[] = segments.get(parent) ?? [];
    const slot = slots?.get(bone);
    if (slots && slot === undefined) throw new RangeError(`Missing twist helper ${bone} in the skin palette.`);
    stations.push({ bone, translation, fraction: segmentTwist.fraction, slot: slot ?? stations.length });
    segments.set(parent, stations);
  }
  return new Map(
    rest.flatMap(({ bone, worldPosition, worldRotation }) => {
      const stations: IStation[] | undefined = segments
        .get(bone)
        ?.sort((a, b) => a.fraction - b.fraction);
      if (stations === undefined) return [];
      const last: IStation = stations.at(-1)!;
      const reach: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        worldRotation,
        last.translation,
      );
      // The fraction at a place is its share of the way to the last helper, in fractions.
      const square: number = AutoMovieGeometryVector3.dot(reach, reach);
      const distribute = (place: IAutoMovieVector3, weight: number, emit: IEmit): void => {
        const along: number = square === 0
          ? 0
          : (((place.x - worldPosition.x) * reach.x + (place.y - worldPosition.y) * reach.y +
            (place.z - worldPosition.z) * reach.z) / square) * last.fraction;
        let next = 0;
        while (next < stations.length && stations[next]!.fraction <= along) ++next;
        if (next === stations.length) return emit(last.slot, weight, last.bone);
        const after: IStation = stations[next]!;
        const before: IStation | undefined = stations[next - 1];
        if (before === undefined) return emit(after.slot, weight, after.bone);
        const share: number =
          (along - before.fraction) / (after.fraction - before.fraction);
        emit(before.slot, weight * (1 - share), before.bone);
        emit(after.slot, weight * share, after.bone);
      };
      const read = (place: IAutoMovieVector3): ITwistShare[] => {
        const result: ITwistShare[] = [];
        distribute(place, 1, (_, share, name) => result.push({ bone: name, share }));
        return result;
      };
      return [[bone, Object.assign(read, { distribute })] satisfies [string, IReader]];
    }),
  );
}

type IEmit = (slot: number, weight: number, bone: string) => void;
interface IReader {
  (place: IAutoMovieVector3): readonly ITwistShare[];
  distribute(place: IAutoMovieVector3, weight: number, emit: IEmit): void;
}

/** The share of a bone's skin that one of its helpers takes. */
interface ITwistShare {
  readonly bone: string;
  readonly share: number;
}

/** A helper's place along its segment. */
interface IStation {
  readonly slot: number;
  readonly bone: string;
  readonly translation: IAutoMovieVector3;
  readonly fraction: number;
}
