import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieResolvedMass,
  IAutoMovieStagedCurve,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement as Movement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IMassSpan } from "./IMassSpan";
import { cutVectorTerms } from "./cutVectorTerms";

/**
 * Sum applied forces and moments on one smooth span. Add the terms of
 * degree four through six from transfers for the cubic interpolation bound.
 */
export function appliedTerms(
  applied: readonly Movement.IApplied[],
  centre: IAutoMovieStagedCurve | undefined,
  span: IMassSpan,
  transfers: readonly appliedTerms.ITransfer[] = [],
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
  // The carried load acts in the opposite direction on its bearer.
  // The carried record already contains its own cubic moment. Only
  // the new lever arm can add powers beyond three at this transfer.
  for (const { record, share } of transfers) {
    const { interval, load } = record;
    if (!load || interval.end <= span.begin || interval.start >= span.end) continue;
    const point = cutVectorTerms(record.centre, span);
    const push = cutVectorTerms(load.force, span);
    for (let i = 0; i < 4; ++i)
      force[i] = V.addScaled(force[i]!, push[i]!, -share);
    for (let i = 1; i <= 3; ++i) {
      const arm = V.subtract(point[i]!, about?.[i] ?? zero);
      for (let j = 4 - i; j <= 3; ++j)
        moment[i + j] = V.addScaled(moment[i + j]!, V.cross(arm, push[j]!), -share);
    }
  }
  return { force, moment };
}

export namespace appliedTerms {
  /** Portion of a carried movement borne on one support. */
  export interface ITransfer {
    readonly record: IAutoMovieResolvedMass;
    readonly share: number;
  }
}
