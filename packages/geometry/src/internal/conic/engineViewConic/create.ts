import type { IAutoMovieViewConic } from "@automovie/interface";

import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { geometry } from "../engineConicPreparation/geometry";
import { ELLIPSE } from "../engineViewSection/ELLIPSE";
import { CIRCLE_TURN_PARAMETERS } from "./CIRCLE_TURN_PARAMETERS";
import { turned } from "./turned";

/** Prepare exact conics and only their necessary shared-curvature supports. */
export function create(
  extents: readonly number[],
  shoulders: readonly number[],
  curvatures: readonly number[],
): IAutoMovieViewConic.ICurve {
  const curve: IAutoMovieViewConic.ICurve = geometry(
    NUMBER,
    extents,
    shoulders,
    curvatures,
  );

  // Geometry-only field preparation never pays for these numerical observations.
  for (let q: number = 0; q < curve.quarters.length; ++q) {
    const arc: IAutoMovieViewConic.IQuarter = curve.quarters[q]!;
    if (arc.extents[0] === arc.extents[1] && arc.shoulder === ELLIPSE) {
      arc.parameters = [...CIRCLE_TURN_PARAMETERS];
      continue;
    }
    // End patches and guide curvatures do not enter the native turn.
    for (let i: number = 0; i < q; ++i) {
      const previous: IAutoMovieViewConic.IQuarter = curve.quarters[i]!;
      if (previous.shoulder === arc.shoulder &&
          previous.extents[0] === arc.extents[0] &&
          previous.extents[1] === arc.extents[1]) {
        arc.parameters = [...previous.parameters];
        break;
      }
    }
    if (arc.parameters.length > 0) continue;
    arc.parameters = Array.from(
      { length: 17 },
      (_: unknown, i: number): number =>
        i === 0
          ? 0
          : i === 16
            ? 1
            : turned(arc.extents[0], arc.extents[1], arc.shoulder, i / 16),
    );
  }
  return curve;
}
