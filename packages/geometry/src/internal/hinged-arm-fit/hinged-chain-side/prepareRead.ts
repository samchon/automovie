import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";
import type { ICircle } from "./ICircle";

/**
 * A reader of the circle from the offsets at 0 and 90 degrees; null for a limb
 * straight to within rounding.
 */
export function prepareRead(
  side: IAutoMovieVector3,
): (offset: (swivel: number) => IAutoMovieVector3) => ICircle | null {
  return (offset: (swivel: number) => IAutoMovieVector3): ICircle | null => {
    const zero: IAutoMovieVector3 = offset(0);
    const quarter: IAutoMovieVector3 = offset(90);
    const off: number = AutoMovieGeometryVector3.length(zero);
    const across: number = AutoMovieGeometryVector3.length(quarter);
    if (off < 1e-9 || across < 1e-9) return null;
    const a: number = AutoMovieGeometryVector3.dot(zero, side) / off;
    const b: number = AutoMovieGeometryVector3.dot(quarter, side) / across;
    return {
      off,
      reach: Math.hypot(a, b),
      phase: (Math.atan2(b, a) * 180) / Math.PI,
    };
  };
}
