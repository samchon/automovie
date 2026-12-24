import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import type { ICircle } from "./ICircle";
import { prepareRead } from "./prepareRead";

const positiveModulo = AutoMovieGeometryMath.positiveModulo;

/**
 * The swivel at which the hint-side term is least, the pole of two-bone IK.
 * Parameter side: The unit hint direction across the axis.
 * Returns: A reader, by the mid joint's offset across the axis at a swivel,
 * degrees, of the phase `p`, degrees in [0, 360); null for a limb straight to
 * within rounding.
 */
export function preparePeak(
  side: IAutoMovieVector3,
): (offset: (swivel: number) => IAutoMovieVector3) => number | null {
  const read: (
    offset: (swivel: number) => IAutoMovieVector3,
  ) => ICircle | null = prepareRead(side);
  return (offset: (swivel: number) => IAutoMovieVector3): number | null => {
    const circle: ICircle | null = read(offset);
    return circle === null ? null : positiveModulo(circle.phase, 360);
  };
}
