import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";

/**
 * A reader of the bend-plane normal that displaces the mid joint toward a hint: the hint's
 * component across the root-to-target axis, crossed as the analytic default
 * crosses world-down (`axis x pole`). A hint on the axis gives no plane, so the
 * default is used.
 * Parameter root: The chain root, model metres.
 * Parameter bend: The hint, model metres.
 * Returns: A reader of the unit normal by the effector target, model metres, or
 * of undefined when the hint lies on the axis.
 */
export function prepareHintNormal(
  root: IAutoMovieVector3,
  bend: IAutoMovieVector3,
): (target: IAutoMovieVector3) => IAutoMovieVector3 | undefined {
  const toward: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    bend,
    root,
  );
  return (target: IAutoMovieVector3): IAutoMovieVector3 | undefined => {
    const axis: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      target,
      root,
    );
    if (AutoMovieGeometryVector3.length(axis) < 1e-9) return undefined;
    const unitAxis: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      axis,
    );
    const across: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      toward,
      AutoMovieGeometryVector3.scale(
        unitAxis,
        AutoMovieGeometryVector3.dot(toward, unitAxis),
      ),
    );
    if (AutoMovieGeometryVector3.length(across) < 1e-9) return undefined;
    return AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.cross(
        unitAxis,
        AutoMovieGeometryVector3.normalize(across),
      ),
    );
  };
}
