import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanQuadraticProgram,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanArmSegment } from "../../arm-shape/HumanArmSegment";
import type {
  IHumanArmTrajectoryJacobiansJacobian,
} from "./IHumanArmTrajectoryJacobiansJacobian";
import type {
  IHumanArmTrajectoryLimitsRead,
} from "./IHumanArmTrajectoryLimitsRead";
import {
  prepareHumanArmCarriedJacobian,
} from "./prepareHumanArmCarriedJacobian";
import {
  prepareHumanArmTrajectoryLimits,
} from "./prepareHumanArmTrajectoryLimits";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import { prepareLocated as humanArmTrajectoryPairsPrepareLocated } from "../human-arm-trajectory-pairs/prepareLocated";
import type { ILocated as IHumanArmTrajectoryPairsLocated } from "../human-arm-trajectory-pairs/ILocated";

/**
 * Linearise the limited points' distance bounds at one hold waypoint.
 * Parameter c: The trajectory context.
 * Parameter a: The arm.
 * Parameter k: The waypoint.
 * Parameter site: Its task.
 * Parameter index: The convex owner's variable mapping.
 * Returns: The reader of one affine distance row per nonzero task-point
 * residual, at the current merit evaluation and its placements, the shared
 * segment Jacobians at the iterate and the exact-penalty weight.
 */
export function prepareHumanArmTrajectoryLimitRows(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  k: number,
  site: IHumanArmTrajectoryModelSite,
  index: (a: number, k: number, f: number) => number,
): (
  at: IHumanArmTrajectoryModelEvaluation,
  jac: readonly (readonly IHumanArmTrajectoryJacobiansJacobian[])[],
  weight: number,
) => IAutoMovieMotionHumanQuadraticProgram.IRow[] {
  if (site.limits === undefined && site.skinDistance === undefined)
    return (): IAutoMovieMotionHumanQuadraticProgram.IRow[] => [];
  const limits: ReturnType<typeof prepareHumanArmTrajectoryLimits> =
    prepareHumanArmTrajectoryLimits(site, c.frames[a]![k]!);
  const locate: ReturnType<
    ReturnType<typeof humanArmTrajectoryPairsPrepareLocated>
  > = humanArmTrajectoryPairsPrepareLocated(c, a)(k, site);
  const variables: readonly number[] = c.free[a]!.map(
    (_: number, f: number): number => index(a, k, f),
  );
  // The arm the site rides on, its segment's motion at the point and its
  // variables.
  const { on }: IHumanArmTrajectoryModelSite = site;
  const parent: IParent | undefined =
    on === undefined
      ? undefined
      : {
          arm: on.arm,
          owner: on.owner,
          variables: c.free[on.arm]!.map((_: number, f: number): number =>
            index(on.arm, k, f),
          ),
        };
  return (
    at: IHumanArmTrajectoryModelEvaluation,
    jac: readonly (readonly IHumanArmTrajectoryJacobiansJacobian[])[],
    weight: number,
  ): IAutoMovieMotionHumanQuadraticProgram.IRow[] => {
    const located: IHumanArmTrajectoryPairsLocated = locate(
      (arm: number): IAutoMovieMotionHumanArmGeometry.IPlaced =>
        at.placed[arm]![k]!,
    );
    const carried: ReturnType<typeof prepareHumanArmCarriedJacobian> =
      prepareHumanArmCarriedJacobian(at.placed[a]![k]!, jac[a]![k]!);
    const ridden: ReturnType<typeof prepareHumanArmCarriedJacobian> | undefined =
      parent === undefined
        ? undefined
        : prepareHumanArmCarriedJacobian(
            at.placed[parent.arm]![k]!,
            jac[parent.arm]![k]!,
          );
    return limits(located, at.placed[a]![k]!).flatMap(
      (
        limit: IHumanArmTrajectoryLimitsRead,
        i: number,
      ): IAutoMovieMotionHumanQuadraticProgram.IRow[] => {
        if (limit.distance <= 1e-6) return [];
        const dir: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(limit.contact, limit.point),
          1000 / limit.distance,
        );
        return [
          {
            key: `t|${a}|${k}|${i}`,
            index: [...variables, ...(parent?.variables ?? [])],
            coef: [
              ...carried("hand", limit.contact).map(
                (column: IAutoMovieVector3): number =>
                  AutoMovieEngineVector3.dot(column, dir),
              ),
              ...(parent === undefined || ridden === undefined
                ? []
                : ridden(parent.owner, limit.point).map(
                    (column: IAutoMovieVector3): number =>
                      -AutoMovieEngineVector3.dot(column, dir),
                  )),
            ],
            l: -Infinity,
            u: limit.allowance - limit.distance,
            weight,
          },
        ];
      },
    );
  };
}

/**
 * The arm a site rides on, as its rows read it.
 */
interface IParent {
  /**
   * The arm.
   */
  arm: number;

  /**
   * The segment the site rides.
   */
  owner: HumanArmSegment;

  /**
   * Its variables at the waypoint.
   */
  variables: readonly number[];
}
