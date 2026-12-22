import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

/** Share of the step that film shows as a jump from which two poses are told apart. */
const SHARE: number = 0.5;

/** Whether film could show the step between two poses, given by their world joints. */
export function visiblyParted(first: ReadonlyMap<string, Frame>, last: ReadonlyMap<string, Frame>): boolean {
  for (const [bone, { position, rotation }] of first) {
    const other: Frame | undefined = last.get(bone);
    if (other && (V.distance(position, other.position) > SHARE * Film.FILM_JUMP ||
        Q.angle(rotation, other.rotation) > SHARE * Film.FILM_SITE_ATTITUDE * Q.DEG2RAD)) return true;
  }
  return false;
}
