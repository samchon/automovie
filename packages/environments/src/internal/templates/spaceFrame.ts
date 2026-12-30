import type { IAutoMovieModelDeclaration, IAutoMoviePartFrame } from "@automovie/interface";

import { SPACE_QUATERNIONS } from "./SPACE_QUATERNIONS";

/** Construct a rigid part frame in metres and right-handed unit quaternion. */
export function spaceFrame(
  x: IAutoMovieModelDeclaration.IExpression<string>,
  y: IAutoMovieModelDeclaration.IExpression<string>,
  z: number,
  xyzw: readonly [number, number, number, number] = SPACE_QUATERNIONS.IDENTITY,
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartFrame, string> {
  return { xyz: [x, y, z], xyzw };
}
