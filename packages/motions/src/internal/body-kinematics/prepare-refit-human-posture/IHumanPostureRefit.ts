import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import type { prepareApplyHumanLimbFit } from "../../limb-chain-placement/prepareApplyHumanLimbFit";
import type { IHumanPostureRoute } from "../IHumanPostureRoute";

/**
 * A body's posture refit and the individual fits it uses.
 */
export interface IHumanPostureRefit {
  (
    pose: IAutoMoviePose,
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    near: IAutoMovieMotionHumanResolveHumanPosture.INear,
    live?: Pick<IHumanPostureRoute, "assess" | "incumbents">,
  ): IAutoMovieMotionHumanResolveHumanPosture.ISeeded;

  /** The prepared fits of single limbs, by limb. */
  readonly single: Readonly<
    Record<AutoMovieHumanLimb, ReturnType<typeof prepareApplyHumanLimbFit>>
  >;
}
