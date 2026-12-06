import type { IAutoMovieQuaternion } from "@automovie/interface";
import { MOTION_KEY_ONE } from "../exact-polynomials/motionKeyFraction";

import { addScaled } from "./addScaled";
import type { AxisReader } from "./AxisReader";
import { center } from "./center";
import { difference } from "./difference";
import type { IAxis } from "./IAxis";
import type { ICenterPath } from "./ICenterPath";
import type { IRoundShape } from "./IRoundShape";
import type { FractionVector } from "./FractionVector";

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
