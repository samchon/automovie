import type { IAutoMovieQuaternion } from "@automovie/interface";

import { MOTION_KEY_ONE } from "../exact-polynomials/motionKeyFraction";
import type { AxisReader } from "./AxisReader";
import type { FractionVector } from "./FractionVector";
import type { IAxis } from "./IAxis";
import type { ICenterPath } from "./ICenterPath";
import type { IRoundShape } from "./IRoundShape";
import { addScaled } from "./addScaled";
import { center } from "./center";
import { difference } from "./difference";

/** Keep the axis offset fixed for a path with no angular motion. */
export function prepareTranslatedAxis(
  shape: IRoundShape,
  rotation: IAutoMovieQuaternion,
  at: ICenterPath["at"],
): AxisReader | undefined {
  if (shape.tip === undefined) return undefined;
  const direction: FractionVector = center(
    { position: { x: 0, y: 0, z: 0 }, rotation },
    difference(shape.tip, shape.offset),
  )!;
  return (t: number): IAxis | undefined => {
    const start: FractionVector | undefined = at(t);
    return start === undefined
      ? undefined
      : { start, end: addScaled(start, direction, MOTION_KEY_ONE) };
  };
}
