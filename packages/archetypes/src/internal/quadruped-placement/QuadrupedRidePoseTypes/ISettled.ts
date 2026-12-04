import type * as QuadrupedPosePlan from "../QuadrupedPosePlan";
import { type IRange } from "../../quadruped-anatomy/QuadrupedRootRange";

import type { Targets } from "./Targets";

/**
 * What four goals settle under one nod before any chain is solved
 * (`QuadrupedRidePose.prepare`'s `settle`).
 */
export interface ISettled {
  /*
   * The axial goals: the neck's nod.
   */
  axial: QuadrupedPosePlan.Goals;

  /*
   * The body's frames at the nod, before the root is chosen.
   */
  preview: QuadrupedPosePlan.IState;

  /*
   * Each limb's target, its constraint relaxed.
   */
  targets: Targets;

  /*
   * The body floor's lowest root translation, metres.
   */
  floor: number;

  /*
   * The coordinates' scale, metres, for the roundoff budgets.
   */
  coordinateScale: number;

  /*
   * The common root interval.
   */
  range: IRange;

  /*
   * An axial bar's goal turned by an angle about model X.
   */
  bar: (
    bone: QuadrupedPosePlan.Axial,
    angle: number,
  ) => QuadrupedPosePlan.Goal;

  /*
   * The pelvis's turn at a root height.
   */
  pelvis: (height: number) => number;
}
