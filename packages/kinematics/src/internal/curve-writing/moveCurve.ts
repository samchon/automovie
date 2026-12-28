import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Write a place or an attitude that is stated in a resting frame in the axes that this
 * frame is stated in.
 *
 * Both maps are linear in the stored numbers, so each cubic stays one cubic and nothing
 * is approximated.
 */
export function moveCurve(
  curve: IAutoMovieStagedCurve,
  frame: IAutoMovieRigidTransform,
): IAutoMovieStagedCurve {
  const { width, coefficients } = curve;
  const moved: Float64Array = new Float64Array(coefficients.length);
  for (let piece: number = 0; piece < curve.times.length - 1; ++piece)
    for (let order: number = 0; order < 4; ++order) {
      const read = (component: number): number => coefficients[4 * (width * piece +
        component) +
        order]!;
      const numbers: readonly number[] =
        curve.kind === "attitude"
          ? turn(frame.rotation, {
              x: read(0),
              y: read(1),
              z: read(2),
              w: read(3),
            })
          : shift(frame, { x: read(0), y: read(1), z: read(2) }, order === 0);
      numbers.forEach((value, component): void => {
        moved[4 * (width * piece + component) + order] = value;
      });
    }
  const end = curve.terminal;
  if (!end) return { ...curve, coefficients: moved };
  const point = { x: end[0]!, y: end[1]!, z: end[2]! };
  const terminal = Float64Array.from(curve.kind === "attitude"
    ? turn(frame.rotation, { ...point, w: end[3]! })
    : shift(frame, point, true));
  return { ...curve, coefficients: moved, terminal };
}

function turn(
  by: IAutoMovieQuaternion,
  attitude: IAutoMovieQuaternion,
): readonly number[] {
  const { x, y, z, w }: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    by,
    attitude,
  );
  return [x, y, z, w];
}

function shift(
  frame: IAutoMovieRigidTransform,
  place: IAutoMovieVector3,
  constant: boolean,
): readonly number[] {
  const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    frame.rotation,
    place,
  );
  // The origin of the frame belongs to the value alone and to no rate.
  return constant
    ? [x + frame.position.x, y + frame.position.y, z + frame.position.z]
    : [x, y, z];
}
