import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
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
      if (previous.shoulder !== arc.shoulder) continue;
      if (
        previous.extents[0] === arc.extents[0] &&
        previous.extents[1] === arc.extents[1]
      ) {
        arc.parameters = [...previous.parameters];
        break;
      }
      if (
        previous.extents[0] === arc.extents[1] &&
        previous.extents[1] === arc.extents[0]
      ) {
        const prev: readonly number[] = previous.parameters;
        const mirrored: number[] = new Array<number>(17);
        mirrored[0] = 0;
        for (let k: number = 1; k < 16; ++k) mirrored[k] = 1 - prev[16 - k]!;
        mirrored[16] = 1;
        arc.parameters = mirrored;
        break;
      }
    }
    if (arc.parameters.length > 0) continue;
    const params: number[] = new Array<number>(17);
    params[0] = 0;
    params[16] = 1;
    if (arc.extents[0] === arc.extents[1]) {
      for (let i: number = 1; i < 8; ++i) {
        const value: number = turned(
          arc.extents[0],
          arc.extents[1],
          arc.shoulder,
          i / 16,
        );
        params[i] = value;
        params[16 - i] = 1 - value;
      }
      params[8] = 0.5;
    } else {
      for (let i: number = 1; i < 16; ++i)
        params[i] =
          turned(arc.extents[0], arc.extents[1], arc.shoulder, i / 16);
    }
    arc.parameters = params;
  }
  return curve;
}
