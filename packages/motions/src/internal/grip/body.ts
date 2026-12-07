import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { prepareHumanGripBodyGoal } from "../reach-placement/prepareHumanGripBodyGoal";
import type { IGrasp } from "./IGrasp";

/**
 * A grasp of a body site (a partner's palm, one's own wrist): the palm laid on
 * the site against its outward normal, held fixed unless the author frees it,
 * the preshape the flat hand.
 */
export function body<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  time: number,
): IGrasp {
  return {
    side: props.side,
    kind: props.grip ?? "power",
    goal: prepareHumanGripBodyGoal(context, props, time),
    hand: undefined,
    socket: undefined,
    prop: undefined,
    open: HumanHandShape(props.side, "flat"),
    fingers: undefined,
  };
}
