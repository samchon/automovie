import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { multiply } from "./multiply";
import { prepareAxisAngle } from "./prepareAxisAngle";

const aboutX: (degrees: number) => IAutoMovieQuaternion = prepareAxisAngle({
  x: 1,
  y: 0,
  z: 0,
});
const aboutY: (degrees: number) => IAutoMovieQuaternion = prepareAxisAngle({
  x: 0,
  y: 1,
  z: 0,
});
const aboutZ: (degrees: number) => IAutoMovieQuaternion = prepareAxisAngle({
  x: 0,
  y: 0,
  z: 1,
});

/**
 * The rotation of three turns in degrees: about X, then about the Y and the Z that the
 * turns before have moved, `qX qY qZ`. An axis that is absent does not turn.
 */
export function turnXYZ(
  { x = 0, y = 0, z = 0 }: Partial<IAutoMovieVector3>,
): IAutoMovieQuaternion {
  return multiply(multiply(aboutX(x), aboutY(y)), aboutZ(z));
}
