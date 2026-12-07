import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareInertialValue } from "./prepareInertialValue";

/**
 * Prepare the decay of a vector's offset, per axis.
 */
export function prepareDecay(
  x: IAutoMovieVector3,
  v: IAutoMovieVector3,
  duration: number,
  through: boolean,
): (t: number) => IAutoMovieVector3 {
  const alongX: (t: number) => number = prepareInertialValue(
    x.x,
    v.x,
    duration,
    through,
  );
  const alongY: (t: number) => number = prepareInertialValue(
    x.y,
    v.y,
    duration,
    through,
  );
  const alongZ: (t: number) => number = prepareInertialValue(
    x.z,
    v.z,
    duration,
    through,
  );
  return (t: number): IAutoMovieVector3 => ({
    x: alongX(t),
    y: alongY(t),
    z: alongZ(t),
  });
}
