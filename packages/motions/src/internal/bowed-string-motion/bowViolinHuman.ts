import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBowViolinParams,
} from "@automovie/interface";

import { BOW_VIOLIN } from "./BOW_VIOLIN";
import { HUMAN_BOW_LIFT } from "./HUMAN_BOW_LIFT";
import { HUMAN_BOW_TILT } from "./HUMAN_BOW_TILT";
import { HUMAN_BOW_TRAVEL } from "./HUMAN_BOW_TRAVEL";
import { declareHumanBowHair } from "./declareHumanBowHair";

/** Sound one open string for this occurrence. */
export function bowViolinHuman(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBowViolinParams>,
): ReturnType<typeof BOW_VIOLIN> {
  const {
    bow,
    violin,
    string,
    direction = "down",
    duration = 1,
  }: IAutoMovieMotionHumanBowViolinParams = context.params;
  const bar: IAutoMovieMotionFrameTargetSite & { entity: string } = {
    type: "site",
    entity: violin,
    site: string,
  };
  return BOW_VIOLIN(context, {
    timing: {
      type: "sequence",
      props: {
        phases: [
          {
            name: "approach",
            length: {
              type: "aimed",
              reach: {
                type: "effector",
                limb: "rightArm",
                side: "right",
                target: bar,
                effector: { type: "held", prop: bow, site: "hairFrog" },
              },
              target: 0.03,
            },
            event: false,
          },
          { name: "ready", length: 0.2, fixed: true },
          { name: "contact", length: duration, fixed: true },
          { name: "lift", length: { type: "range", range: HUMAN_BOW_LIFT } },
        ],
      },
    },
    operands: [
      {
        type: "custodyCarry",
        props: { prop: bow, sides: ["right"], start: "start", end: "end" },
      },
      declareHumanBowHair({
        bow,
        string: bar,
        tilt: HUMAN_BOW_TILT[string],
        sounding: -0.4,
        travel: HUMAN_BOW_TRAVEL[direction],
        clearance: 0.035,
      }),
    ],
  });
}
