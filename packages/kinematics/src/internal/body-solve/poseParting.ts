import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

/** Share of the step that film shows as a jump from which two poses are told apart. */
const SHARE: number = 0.5;

/**
 * How far two poses, given by their world joints, stand apart. Film could show
 * the step between them where it is above one.
 */
export function poseParting(first: ReadonlyMap<string, Frame>, last: ReadonlyMap<string, Frame>): number {
  let most: number = 0;
  for (const [bone, { position, rotation }] of first) {
    const other: Frame | undefined = last.get(bone);
    if (other) most = Math.max(most, V.distance(position, other.position) / (SHARE * Film.FILM_JUMP),
      Q.angle(rotation, other.rotation) / (SHARE * Film.FILM_SITE_ATTITUDE * Q.DEG2RAD));
  }
  return most;
}
