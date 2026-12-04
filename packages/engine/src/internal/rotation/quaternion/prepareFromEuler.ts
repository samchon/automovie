import { prepareAxisAngle } from "./prepareAxisAngle";
import { identity } from "./identity";
import { multiply } from "./multiply";
import type {
  IAutoMovieEuler,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * Prepare the three axis readers of intrinsic Euler angles and return a
 * function that builds a quaternion from each Euler angle record in degrees.
 *
 * Each read multiplies the axis rotations in the record's order. For XYZ this
 * forms qX times qY times qZ. An order letter naming no axis throws a
 * `TypeError` at the read. Every read is a fresh quaternion.
 */
export function prepareFromEuler(): (
  euler: IAutoMovieEuler,
) => IAutoMovieQuaternion {
  const aboutX: (angleDeg: number) => IAutoMovieQuaternion = prepareAxisAngle(
    {
      x: 1,
      y: 0,
      z: 0,
    },
  );
  const aboutY: (angleDeg: number) => IAutoMovieQuaternion = prepareAxisAngle(
    {
      x: 0,
      y: 1,
      z: 0,
    },
  );
  const aboutZ: (angleDeg: number) => IAutoMovieQuaternion = prepareAxisAngle(
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  return (euler: IAutoMovieEuler): IAutoMovieQuaternion => {
    let result: IAutoMovieQuaternion = identity();
    for (const letter of euler.order) {
      if (letter !== "X" && letter !== "Y" && letter !== "Z")
        throw new TypeError(
          `Euler order ${euler.order} names no axis ${letter}`,
        );
      const factor: IAutoMovieQuaternion =
        letter === "X"
          ? aboutX(euler.x)
          : letter === "Y"
            ? aboutY(euler.y)
            : aboutZ(euler.z);
      result = multiply(result, factor);
    }
    return result;
  };
}
