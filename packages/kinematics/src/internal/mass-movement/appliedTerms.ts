import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement as Movement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IMassSpan } from "./IMassSpan";
import { cutVectorTerms } from "./cutVectorTerms";

/** Sum the cubic forces and sixth-degree moments about a common moving point on one smooth span. */
export function appliedTerms(
  applied: readonly Movement.IApplied[],
  centre: IAutoMovieStagedCurve | undefined,
  span: IMassSpan,
): { force: Vector[]; moment: Vector[] } {
  const zero = { x: 0, y: 0, z: 0 };
  const force = new Array<Vector>(4).fill(zero);
  const moment = new Array<Vector>(7).fill(zero);
  const about = centre && cutVectorTerms(centre, span);
  for (const load of applied) {
    const push = cutVectorTerms(load.force, span);
    const twist = load.moment && cutVectorTerms(load.moment, span);
    const point = load.at && cutVectorTerms(load.at, span);
    for (let i = 0; i < 4; ++i) {
      force[i] = V.add(force[i]!, push[i]!);
      if (twist) moment[i] = V.add(moment[i]!, twist[i]!);
      if (!point) continue;
      const arm = V.subtract(point[i]!, about?.[i] ?? zero);
      for (let j = 0; j < 4; ++j)
        moment[i + j] = V.add(moment[i + j]!, V.cross(arm, push[j]!));
    }
  }
  return { force, moment };
}
