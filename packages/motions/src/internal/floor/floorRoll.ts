import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRoll,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { ROLL_CROUCH } from "./ROLL_CROUCH";
import { ROLL_TURN } from "./ROLL_TURN";
import { cutsFrom } from "./cutsFrom";
import { prepareFloorBase } from "./prepareFloorBase";

/** Crouches into a tuck, rolls over the back and rises. */
export function floorRoll(
  context: IAutoMovieMotionHumanActionContext,
  direction: IAutoMovieMotionHumanRoll.IParams["direction"],
): ReturnType<typeof prepare> {
  const crouch: IAutoMovieMotionHumanPhases.Length = {
    type: "range",
    range: ROLL_CROUCH,
  };
  const half: IAutoMovieMotionHumanPhases.Length = {
    type: "range",
    range: ROLL_TURN,
    share: 0.5,
  };
  return prepare(context, {
    timing: {
      phases: [
        { name: "crouching", length: crouch, event: false, fixed: true },
        { name: "tucked", length: half, fixed: true },
        { name: "over", length: half, fixed: true },
        { name: "rolled", length: crouch, fixed: true },
        { name: "risen", length: 0 },
      ],
    },
    operands: [
      AutoMovieMotionHumanBase.roll({
        start: "start",
        tucked: "tucked",
        rolled: "rolled",
        risen: "risen",
        direction,
      }),
    ],
    interrupts: cutsFrom("risen"),
  });
}

const prepare: ReturnType<typeof prepareFloorBase> = prepareFloorBase("tumble");
