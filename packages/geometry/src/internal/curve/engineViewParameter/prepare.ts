import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseGeometry } from "../../geometry-result/refuseGeometry";

/**
 * Copy a root or angle map with finite endpoints in millimetres.
 *
 * An angle map needs a positive representable span. `undefined` keeps the
 * station identity; an invalid map returns its diagnostic.
 */
export function prepare(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
): IAutoMovieResult<IAutoMovieConstructionOutlineParameter | undefined, IAutoMovieGeometryError, null> {
  if (parameter === undefined) return { success: true, value: undefined };
  if (parameter.type === "root")
    return Number.isFinite(parameter.pole)
      ? { success: true, value: { ...parameter } }
      : refuseGeometry(
          "measurement",
          "root parameter needs a finite pole station",
          {
            path: "$input.parameter",
            value: parameter,
            expected: "A root parameter with a finite pole station.",
            fix: "Supply a finite pole coordinate in millimetres.",
          },
        );
  // Finite endpoints can still overflow their span.
  return parameter.top > parameter.bottom &&
    parameter.top - parameter.bottom < Infinity
    ? { success: true, value: { ...parameter } }
    : refuseGeometry(
        "measurement",
        "angle parameter needs increasing endpoints and a representable span",
        {
          path: "$input.parameter",
          value: parameter,
          expected: "An angle interval with top above bottom and a representable span.",
          fix: "Use two increasing station endpoints whose difference is representable.",
        },
      );
}
