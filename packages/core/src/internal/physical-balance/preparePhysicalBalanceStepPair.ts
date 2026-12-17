import type {
  IAutoMoviePhysicalSupportPatch,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalBalance } from "../../physics/dynamics/AutoMovieCorePhysicalBalance";
import { prepareConvexHull2D } from "../convex-hull/hullQueries";
import { scale } from "../vectors/vector3";
import type { IPhysicalBalanceStepPair } from "./IPhysicalBalanceStepPair";
import { PHYSICAL_BALANCE_MAXIMUM_PASSES } from "./PHYSICAL_BALANCE_MAXIMUM_PASSES";
import { PHYSICAL_BALANCE_SETTLED_DISTANCE } from "./PHYSICAL_BALANCE_SETTLED_DISTANCE";
import { preparePhysicalBalanceDiverge } from "./preparePhysicalBalanceDiverge";
import { preparePhysicalBalanceExcess } from "./preparePhysicalBalanceExcess";
import { preparePhysicalBalanceHeld } from "./preparePhysicalBalanceHeld";
import { preparePhysicalBalanceSwing } from "./preparePhysicalBalanceSwing";
import { preparePhysicalBalanceUntil } from "./preparePhysicalBalanceUntil";
import { searchPhysicalBalanceStep } from "./searchPhysicalBalanceStep";

/**
 * Plan one displacement for the two feet of a diagonal pair.
 *
 * The remaining diagonal holds the centre of pressure, following Chen et al.
 * (2022), section 2.1, and the MIT Cheetah trot.
 */

export function preparePhysicalBalanceStepPair(
  scope: AutoMovieCorePhysicalBalance.IAssessment,
): (
  lead: IAutoMoviePhysicalSupportPatch,
  partner: IAutoMoviePhysicalSupportPatch,
) => IPhysicalBalanceStepPair {
  const {
    input,
    capturePoint,
    omega,
  }: AutoMovieCorePhysicalBalance.IAssessment = scope;
  const held = preparePhysicalBalanceHeld(scope);
  const swing = preparePhysicalBalanceSwing(scope);
  const until = preparePhysicalBalanceUntil(scope);
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    prepareConvexHull2D();
  return (lead, partner) => {
    const rest: IAutoMovieVector3[] = input.supports
      .filter(
        (other: (typeof input.supports)[number]): boolean =>
          other !== lead && other !== partner,
      )
      .flatMap(
        (other: (typeof input.supports)[number]): IAutoMovieVector3[] =>
          other.points,
      );
    const holding: IAutoMovieVector3[] = held(hullOf(rest));
    function moved(
      support: IAutoMoviePhysicalSupportPatch,
      d: IAutoMovieVector3,
    ): IAutoMovieVector3[] {
      return support.points.map(
        (p: IAutoMovieVector3): IAutoMovieVector3 => ({
          x: p.x + d.x,
          y: p.y,
          z: p.z + d.z,
        }),
      );
    }
    function after(d: IAutoMovieVector3): IAutoMovieVector3[] {
      return held(hullOf([...rest, ...moved(lead, d), ...moved(partner, d)]));
    }
    const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const stillExcess = preparePhysicalBalanceExcess(after(still));
    const diverge = preparePhysicalBalanceDiverge(capturePoint, holding);
    function place(xi: IAutoMovieVector3): IAutoMovieVector3 {
      if (stillExcess(xi) <= 0) return still;
      const aim: IAutoMovieVector3 = {
        x: xi.x - lead.position.x,
        y: 0,
        z: xi.z - lead.position.z,
      };
      const gap: number = Math.hypot(aim.x, aim.z);
      if (
        gap <= input.maximumStep &&
        preparePhysicalBalanceExcess(after(aim))(xi) <= 0
      )
        return aim;
      const toward: IAutoMovieVector3 =
        gap > 0
          ? { x: aim.x / gap, y: 0, z: aim.z / gap }
          : { x: 0, y: 0, z: 1 };
      function step(d: number): IAutoMovieVector3 {
        return scale(toward, d);
      }
      return searchPhysicalBalanceStep(input.maximumStep, step, after, xi);
    }
    let distance: number = Math.min(
      input.maximumStep,
      Math.hypot(
        capturePoint.x - lead.position.x,
        capturePoint.z - lead.position.z,
      ),
    );
    let travel: IAutoMovieVector3 = still;
    let landing: IAutoMovieVector3 = { ...capturePoint };
    for (let pass: number = 0; pass < PHYSICAL_BALANCE_MAXIMUM_PASSES; pass++) {
      const before: IAutoMovieVector3 = travel;
      landing = diverge(omega * until(distance));
      travel = place(landing);
      distance = Math.hypot(travel.x, travel.z);
      if (
        Math.hypot(travel.x - before.x, travel.z - before.z) <=
        PHYSICAL_BALANCE_SETTLED_DISTANCE
      )
        break;
    }
    const violation: number = preparePhysicalBalanceExcess(after(travel))(
      landing,
    );
    return {
      travel,
      distance,
      seconds: swing(distance),
      viable: violation <= PHYSICAL_BALANCE_SETTLED_DISTANCE,
      violation,
    };
  };
}
