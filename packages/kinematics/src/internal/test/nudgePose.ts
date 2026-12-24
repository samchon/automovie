import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedPart, IAutoMovieResolvedPose, IAutoMovieVector3 } from "@automovie/interface";

/**
 * The pose after each unknown has moved by its own step, written anew from the definition of
 * a column: a root shifts in metres and then turns by one rotation vector in degrees, both in
 * world axes, and a coordinate grows in its unit.
 *
 * @param steps One step for each unknown in their order.
 */
export function nudgePose(pose: IAutoMovieResolvedPose, unknowns: readonly IAutoMovieResolvedPart.IUnknown[], steps: ArrayLike<number>): IAutoMovieResolvedPose {
  const { add, scale } = AutoMovieGeometryVector3;
  const { fromAxisAngleVector, multiply, normalize } = AutoMovieGeometryQuaternion;
  let at: number = 0;
  const next = (): number => steps[at++]!;
  const vector = (): IAutoMovieVector3 => {
    const [x, y, z] = [next(), next(), next()];
    return { x, y, z };
  };
  const moved: Map<number, IAutoMovieResolvedPose.IBody> = new Map(pose.bodies.map((one) => [one.body, one]));
  for (const { body, root, coordinates } of unknowns) {
    const before: IAutoMovieResolvedPose.IBody = moved.get(body)!;
    const { position, rotation } = before.root;
    const place = root ? { position: add(position, vector()), rotation: normalize(multiply(fromAxisAngleVector(scale(vector(), Math.PI / 180)), rotation)) } : before.root;
    const values: Float64Array = before.values.slice();
    for (const coordinate of coordinates) values[coordinate] = values[coordinate]! + next();
    moved.set(body, { ...before, root: place, values });
  }
  return { bodies: pose.bodies.map(({ body }) => moved.get(body)!) };
}
