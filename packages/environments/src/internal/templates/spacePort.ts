import type { IAutoMovieModelDeclaration, IAutoMoviePartPort } from "@automovie/interface";

import { SPACE_QUATERNIONS } from "./SPACE_QUATERNIONS";
import { spaceFrame } from "./spaceFrame";

/** Construct a local part port with position, mounting permission and orientation. */
export function spacePort(
  x: IAutoMovieModelDeclaration.IExpression<string>,
  y: IAutoMovieModelDeclaration.IExpression<string>,
  z: number,
  accepts: IAutoMoviePartPort["accepts"] = "both",
  xyzw: readonly [number, number, number, number] = SPACE_QUATERNIONS.IDENTITY,
): IAutoMoviePartPort {
  return {
    frame: spaceFrame(x, y, z, xyzw),
    accepts,
  };
}
