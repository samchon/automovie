import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { BASKETBALL_SHOULDER_FRAME } from "./BASKETBALL_SHOULDER_FRAME";
import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";
import type { IBasketballHeldGrip } from "./IBasketballHeldGrip";

/** Place a held basketball's centre or an open palm at a shoulder-relative key. */
export function basketballGoal(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  radius: number,
  spec: IBasketballGoalSpec,
  grip?: IBasketballHeldGrip,
): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector:
      grip === undefined
        ? { type: "hand", side }
        : { type: "held", prop: grip.prop, site: "grip" },
    target: {
      type: "offset",
      of: BASKETBALL_SHOULDER_FRAME,
      transform: {
        position: AutoMovieMotionHumanFrame.armOffset(
          context,
          side,
          { x: spec.x, y: spec.y, z: spec.z },
          grip === undefined ? radius : 0,
        ),
        rotation: grip === undefined ? spec.palm : grip.rotation(spec.palm),
      },
    },
    track: "live",
  };
}
