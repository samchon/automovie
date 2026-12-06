import type { IAutoMovieViewConic } from "@automovie/interface";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { geometry } from "../engineConicPreparation/geometry";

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
  for (const arc of curve.quarters)
    arc.parameters = Array.from(
      { length: 17 },
      (_: unknown, i: number): number =>
        i === 0
          ? 0
          : i === 16
            ? 1
            : turned(arc.extents[0], arc.extents[1], arc.shoulder, i / 16),
    );
  return curve;
}
