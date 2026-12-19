import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKneel,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { KneelingInstant } from "../base/KneelingInstant";
import { bindBySide } from "../layered-action/bindBySide";
import { EVERYDAY_KNEEL } from "./EVERYDAY_KNEEL";
import { declareEverydayBalance } from "./declareEverydayBalance";

/** Lower onto the requested knees, hold, and rise unless told not to. */
export function everydayKneel(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams>,
): ReturnType<typeof EVERYDAY_KNEEL> {
  const { balance, ...kneeling }: IAutoMovieMotionHumanKneel.IParams =
    context.params;
  return EVERYDAY_KNEEL(
    context,
    bindBySide<KneelingInstant>(
      kneeling.knee ?? { type: "dominant", limb: "foot" },
      (knee: AutoMovieHumanSide) => {
        const {
          clock,
          operation,
        }: ReturnType<typeof AutoMovieMotionHumanBase.prepareKneelTransition> =
          AutoMovieMotionHumanBase.prepareKneelTransition({ ...kneeling, knee });
        return {
          timing: clock,
          operands: [operation],
          groups: [
            declareEverydayBalance<"start" | "end">(balance, {
              by: "hips",
              start: "start",
              end: "end",
            }),
          ],
        };
      },
    ),
  );
}
