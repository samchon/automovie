import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

const up: Vector = { x: 0, y: 1, z: 0 };
const opposed: number = -Math.cos(Tolerance.FILM_SITE_ATTITUDE * Q.DEG2RAD);

export function rideMeets(
  actual: Frame,
  station: Frame,
  plane: boolean = false,
): boolean {
  const normal: Vector = Q.rotateVector(station.rotation, up);
  const delta: Vector = V.subtract(actual.position, station.position);
  const miss: number = plane ? Math.abs(V.dot(delta, normal)) : V.length(delta);
  return miss <= Tolerance.FILM_SITE &&
    V.dot(normal, Q.rotateVector(actual.rotation, up)) <= opposed;
}
