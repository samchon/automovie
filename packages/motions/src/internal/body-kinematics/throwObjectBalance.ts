import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanThrowObjectParams,
} from "@automovie/interface";

import { prepareHumanArmMoveMove } from "../arm-motion-phrases/prepareHumanArmMoveMove";
import { prepareHumanArmTargetOrigin } from "../arm-targeting/prepareHumanArmTargetOrigin";
import { preparePoseBones } from "./preparePoseBones";
import type { OfContext } from "./throw-object-balance/OfContext";
import { prepareTarget } from "./throw-object-balance/prepareTarget";
import { prepareWeight } from "./throw-object-balance/prepareWeight";

/**
 * The balance arm's primitive.
 * Parameter context: The delivery's context.
 * Parameter clock: The delivery's clock: `windup`, `cocked`, `recover` and `end`.
 * Returns: The primitive for a bowling delivery's free arm; none for another
 * style.
 */
export function throwObjectBalance(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThrowObjectParams>,
    OfContext
  >,
  clock: IAutoMovieMotionClock,
): IAutoMovieMotionHumanPrimitive[] {
  if (context.params.style !== "bowling") return [];
  const side: AutoMovieHumanSide =
    (context.params.hand ?? "right") === "left" ? "right" : "left";
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const handBone: AutoMovieHumanoidBone =
    side === "left" ? "leftHand" : "rightHand";
  return [
    prepareHumanArmMoveMove({
      body,
      side,
      start: 0,
      end: clock.end,
      origin: prepareHumanArmTargetOrigin(body, side, "palm")(
        preparePoseBones(body, [handBone])(context.entry.pose),
        {
          origin: context.entry.posture.root,
          yaw: context.entry.posture.yaw,
        },
      ),
      target: prepareTarget(body, side),
      fingerShape: { shape: "relaxed" },
      weight: prepareWeight(clock),
    }),
  ];
}
