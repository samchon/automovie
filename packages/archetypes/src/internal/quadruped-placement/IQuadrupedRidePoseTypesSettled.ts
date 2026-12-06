import type { IQuadrupedPosePlanState } from "./IQuadrupedPosePlanState";
import type { QuadrupedPosePlanAxial } from "./QuadrupedPosePlanAxial";
import type { QuadrupedPosePlanGoal } from "./QuadrupedPosePlanGoal";
import type { QuadrupedPosePlanGoals } from "./QuadrupedPosePlanGoals";
import type { IQuadrupedRootRangeRange } from "../quadruped-anatomy/IQuadrupedRootRangeRange";

import type { QuadrupedRidePoseTypesTargets } from "./QuadrupedRidePoseTypesTargets";

/**
 * What four goals settle under one nod before any chain is solved
 * (`QuadrupedRidePose.prepare`'s `settle`).
 */
export interface IQuadrupedRidePoseTypesSettled {
  /**
   * The axial goals: the neck's nod.
   */
  axial: QuadrupedPosePlanGoals;

  /**
   * The body's frames at the nod, before the root is chosen.
   */
  preview: IQuadrupedPosePlanState;

  /**
   * Each limb's target, its constraint relaxed.
   */
  targets: QuadrupedRidePoseTypesTargets;

  /**
   * The body floor's lowest root translation, metres.
   */
  floor: number;

  /**
   * The coordinates' scale, metres, for the roundoff budgets.
   */
  coordinateScale: number;

  /**
   * The common root interval.
   */
  range: IQuadrupedRootRangeRange;

  /**
   * An axial bar's goal turned by an angle about model X.
   */
  bar: (
    bone: QuadrupedPosePlanAxial,
    angle: number,
  ) => QuadrupedPosePlanGoal;

  /**
   * The pelvis's turn at a root height.
   */
  pelvis: (height: number) => number;
}
