import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineMotionBound,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_GROUP_ANGULAR_REFINEMENT } from "./HUMAN_GROUP_ANGULAR_REFINEMENT";
import { HUMAN_GROUP_ZERO_SPEED } from "./HUMAN_GROUP_ZERO_SPEED";
import type { HumanGroupTravelWindow } from "./HumanGroupTravelWindow";
import type { IHumanGroupMargin as IMargin } from "./IHumanGroupMargin";
import type { IHumanGroupPlaced } from "./IHumanGroupPlaced";
import type { IHumanGroupPlacedEdge as IPlacedEdge } from "./IHumanGroupPlacedEdge";
import type { IHumanGroupPose as IGroupPose } from "./IHumanGroupPose";
import type { IHumanGroupSpeed } from "./IHumanGroupSpeed";
import { prepareGroupContactPhases } from "./prepareGroupContactPhases";
import { prepareHumanGroupTravel } from "./prepareHumanGroupTravel";
import { readGroupContactMargin } from "./readGroupContactMargin";
import { refuseHumanGroupContact as refuse } from "./refuseHumanGroupContact";

/**
 * Certify each graph phase against both actors' actual relative travel.
 *
 * @param boundaries The pair's phase instants (`readHumanGroupPhaseBoundaries`);
 *   `undefined` for a fixed pair, checked once at `first`.
 */
export function admitHumanGroupPhases(
  axis: string,
  a: string,
  left: IHumanGroupPlaced,
  b: string,
  right: IHumanGroupPlaced,
  edges: readonly IPlacedEdge[],
  first: number,
  boundaries: readonly number[] | undefined,
): void {
  if (boundaries === undefined) {
    readGroupContactMargin(
      axis,
      a,
      left.pose,
      b,
      right.pose,
      edges,
      undefined,
      first,
    );
    return;
  }
  const posed: boolean = left.articulation !== undefined || right.articulation !== undefined;
  const activeAt: (start: number, end: number) => readonly IPlacedEdge[] = prepareGroupContactPhases(
    edges,
  );
  let previous: readonly IPlacedEdge[] | undefined;
  let closing: IMargin | undefined;
  for (let i: number = 1; i < boundaries.length; ++i) {
    const start: number = boundaries[i - 1]!;
    const end: number = boundaries[i]!;
    const active: readonly IPlacedEdge[] = activeAt(start, end);
    const window: IAutoMovieMotionInterval = { start, end };
    const l: IHumanGroupSpeed | undefined = left.articulation === undefined
      ? HUMAN_GROUP_ZERO_SPEED
      : left.articulation.speed(window);
    const r: IHumanGroupSpeed | undefined = right.articulation === undefined
      ? HUMAN_GROUP_ZERO_SPEED
      : right.articulation.speed(window);
    const speed: number | undefined = !posed
      ? 0
      : l === undefined || r === undefined
        ? undefined
        : AutoMovieEngineMotionBound.chainSpeed(l.distance, [1], [r.distance]);
    const angular: number | undefined = !posed
      ? 0
      : l === undefined || r === undefined
        ? undefined
        : AutoMovieEngineMotionBound.chainSpeed(l.angle, [1], [r.angle]);
    const travel: HumanGroupTravelWindow | undefined = speed === undefined
      ? undefined
      : prepareHumanGroupTravel(
          left.translation,
          right.translation,
          window,
          speed,
        );
    if (travel === undefined || angular === undefined)
      throw refuse(
        axis,
        { a, b, start, end },
        "the displayed paths have no finite relative travel bound",
        { subject: a, time: start, point: left.read(start).root },
      );
    const margin: IMargin = previous === active ? closing! : read(start);
    closing = read(end);
    certify(travel, angular, start, end, margin);
    previous = active;

    function read(time: number): IMargin {
      if (posed) {
        const lhs: IGroupPose = left.read(time);
        const rhs: IGroupPose = right.read(time);
        const shown: IPlacedEdge[] = active.map(
          (edge): IPlacedEdge => ({
            ...edge,
            aSite: (edge.a.subject === a ? lhs : rhs).site(edge.a),
            bSite: (edge.b.subject === a ? lhs : rhs).site(edge.b),
          }),
        );
        return readGroupContactMargin(
          axis,
          a,
          lhs,
          b,
          rhs,
          shown,
          undefined,
          time,
        );
      }
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        right.translation.offset(time),
        left.translation.offset(time),
      );
      return readGroupContactMargin(
        axis,
        a,
        left.pose,
        b,
        right.pose,
        active,
        offset,
        time,
      );
    }

    function certify(
      travel: HumanGroupTravelWindow,
      angular: number,
      from: number,
      to: number,
      margin: IMargin,
    ): void {
      const distance: number | undefined = travel.travel(from, to);
      const swing: number | undefined = angular === 0
        ? 0
        : AutoMovieEngineMotionBound.chainSpeed(
            0,
            [angular],
            [AutoMovieEngineMath.adjacentFloat64(to - from, true)],
          );
      if (distance !== undefined && swing !== undefined && distance <= margin.distance && swing <= margin.angle)
        return;
      const middle: number = from + (to - from) / 2;
      if (
        distance === undefined ||
        swing === undefined ||
        (distance <= AutoMovieEngineFilmTolerance.REFINEMENT && swing <= HUMAN_GROUP_ANGULAR_REFINEMENT) ||
        middle <= from ||
        middle >= to
      )
        throw refuse(
          axis,
          { a, b, from, to, distance, swing, margin },
          "the displayed paths cannot certify the contact phase to the film resolution",
          { subject: a, time: from, point: left.read(from).root },
        );
      const mid: IMargin = read(middle);
      certify(travel, angular, from, middle, margin);
      certify(travel, angular, middle, to, mid);
    }
  }
}
