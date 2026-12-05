import type { IAutoMovieMotionHumanActionLaw, IAutoMovieMotionHumanScene, IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanActionPlan } from "@automovie/interface";
import { HumanHandrimStroke } from "../../mobility-aids/handrim/HumanHandrimStroke";

import { admitDoorway } from "./admitDoorway";
import { MARGIN } from "./MARGIN";

/**
 * The first stroke of a wheelchair route: it admits the chair through the
 * named opening before the stroke is planned. The rim span is read where the
 * chair stands as the stroke starts; a hand that holds a prop cannot push.
 */
export const wheelchairDoorway: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanScene.IWheelchairDoorway> =
  {
    name: "wheelchairDoorway",
    interrupts: HumanHandrimStroke.interrupts,
    ...(HumanHandrimStroke.yields === undefined
      ? {}
      : { yields: HumanHandrimStroke.yields }),
    plan: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.IWheelchairDoorway>,
    ): IAutoMovieMotionHumanActionPlan => {
      const {
        through,
        aperture,
        margin,
        ...stroke
      }: IAutoMovieMotionHumanScene.IWheelchairDoorway = context.params;
      admitDoorway(context, through, aperture, margin ?? MARGIN, stroke);
      return HumanHandrimStroke.plan({ ...context, params: stroke });
    },
  };
