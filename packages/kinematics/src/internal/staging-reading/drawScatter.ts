import {
  AutoMovieGeometryRandom,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type {
  IAutoMovieRandom,
  IAutoMovieRigidTransform,
  IAutoMovieScatter,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

/** Draw the deviation of one occurrence, evenly on both sides of each axis. The three angles are one turn about one axis. */
export function drawScatter(
  { seed, distance, angle }: IAutoMovieScatter,
  { path, passes }: IAutoMovieStagingAddress,
): IAutoMovieRigidTransform {
  const random: IAutoMovieRandom = AutoMovieGeometryRandom.createRandom(
    AutoMovieGeometryRandom.deriveSeed(
      String(seed),
      ...path,
      ...passes.map(String),
    ),
  );
  const draw = (index: number, most: number): number => most *
    (2 * random.float(index) -
    1);
  return {
    position: {
      x: draw(0, distance.x),
      y: draw(1, distance.y),
      z: draw(2, distance.z),
    },
    rotation: Q.fromAxisAngleVector({
      x: draw(3, angle.x * Q.DEG2RAD),
      y: draw(4, angle.y * Q.DEG2RAD),
      z: draw(5, angle.z * Q.DEG2RAD),
    }),
  };
}
