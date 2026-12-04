import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

/*
 * The trunk's pitch across a steep face's edge: a trajectory pitches its root with
 * each leg's grade the moment the root crosses into the leg, which on a steep
 * face would swing the whole body about the root at once and sweep the
 * hindquarters and tail into the ground behind; a horse instead pitches with
 * the line between its fore and hind support, from the moment its fores cross
 * the edge to the moment its hinds do.
 */
export namespace EquineEdge {
  /*
   * One edge between two legs' grades.
   */
  export interface IEdge {
    /*
     * The edge's trajectory distance, metres.
     */
    at: number;
    /*
     * The trajectory's pitch before the edge, degrees, positive nose-down.
     */
    before: number;
    /*
     * The trajectory's pitch after the edge, degrees, positive nose-down.
     */
    after: number;
    /*
     * How far ahead of the root the fore hooves stand, metres.
     */
    ahead: number;
    /*
     * How far behind the root the hind hooves stand, metres.
     */
    behind: number;
  }

  /*
   * The two edges of a trajectory leg, at its start and at its end.
   * Parameter legs: The trajectory's legs.
   * Parameter index: The leg's index.
   * Parameter plan: The trajectory plan.
   * Parameter hooves: The neutral hoof endpoints, model metres: the left fore's
   * ahead of the root and the left hind's behind it.
   * Returns: The edges.
   */
  export function of(
    legs: readonly AutoMovieArchetypeQuadruped.IRideLeg[],
    index: number,
    plan: AutoMovieArchetypeTrajectory.IPlan,
    hooves: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, IAutoMovieVector3>
    >,
  ): IEdge[] {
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

  /*
   * The pitch to add to the trajectory's at a trajectory distance, degrees, positive
   * nose-down.
   * Parameter edges: The edges.
   * Returns: The reader of the root's trajectory distance, metres: the
   * correction, zero away from every edge.
   */
  export function preparePitch(
    edges: readonly IEdge[],
  ): (distance: number) => number {
    const rows: readonly {
      at: number;
      before: number;
      after: number;
      begin: number;
      width: number;
    }[] = edges.map((edge: IEdge) => ({
      at: edge.at,
      before: edge.before,
      after: edge.after,
      begin: edge.at - edge.ahead,
      width: edge.ahead + edge.behind,
    }));
    return (distance: number): number => {
      let correction: number = 0;
      for (const row of rows) {
        const share: number = Math.min(
          1,
          Math.max(0, (distance - row.begin) / row.width),
        );
        const trajectory: number = distance < row.at ? row.before : row.after;
        correction +=
          row.before + (row.after - row.before) * share - trajectory;
      }
      return correction;
    };
  }
}
