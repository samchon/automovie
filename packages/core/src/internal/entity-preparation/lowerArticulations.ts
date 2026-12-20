import { AutoMovieGeometryAffordanceAdmissionOperations } from "@automovie/geometry";
import type { IAutoMovieAffordance } from "@automovie/interface";

import { articulationJoint } from "./articulationJoint";
import type { ILoweredJoint } from "./ILoweredJoint";

const ARTICULATION_KINDS = AutoMovieGeometryAffordanceAdmissionOperations.ARTICULATION_KINDS;

/** The joints among a model's affordances, in their order. */
export function lowerArticulations(
  affordances: readonly IAutoMovieAffordance[],
): ILoweredJoint[] {
  return affordances
    .filter(({ kind }: IAutoMovieAffordance): boolean =>
      ARTICULATION_KINDS.includes(kind),
    )
    .map(
      (affordance: IAutoMovieAffordance): ILoweredJoint => ({
        id: affordance.id,
        kind: affordance.kind,
        rides: affordance.rides,
        frame: affordance.frame,
        joint: articulationJoint(affordance),
      }),
    );
}
