import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import type { IEquineEdgeEdge } from "./IEquineEdgeEdge";

/**
 * The two edges of a trajectory leg, at its start and at its end.
 * Parameter legs: The trajectory's legs.
 * Parameter index: The leg's index.
 * Parameter plan: The trajectory plan.
 * Parameter hooves: The neutral hoof endpoints, model metres: the left fore's
 * ahead of the root and the left hind's behind it.
 * Returns: The edges.
 */
export function ofEquineEdge(
  legs: readonly AutoMovieArchetypeQuadruped.IRideLeg[],
  index: number,
  plan: AutoMovieArchetypeTrajectory.IPlan,
  hooves: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, IAutoMovieVector3>
  >,
): IEquineEdgeEdge[] {
  const ahead: number = hooves.leftFore.z;
  const behind: number = -hooves.leftHind.z;
  function pitch(
    leg: AutoMovieArchetypeQuadruped.IRideLeg | undefined,
  ): number {
    return leg === undefined || leg.kind !== "straight"
      ? 0
      : (-Math.atan((leg.rise ?? 0) / leg.length) * 180) / Math.PI;
  }
  const span: AutoMovieArchetypeTrajectory.ILegSpan = plan.legSpans[index]!;
  const here: number = pitch(legs[index]);
  return [
    {
      at: span.from,
      before: pitch(legs[index - 1]),
      after: here,
      ahead,
      behind,
    },
    {
      at: span.from + span.span,
      before: here,
      after: pitch(legs[index + 1]),
      ahead,
      behind,
    },
  ];
}
