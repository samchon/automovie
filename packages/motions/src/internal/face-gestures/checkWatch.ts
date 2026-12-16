import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { handToFace } from "../held-prop/handToFace";
import { compileFaceGesture } from "./compileFaceGesture";

/** Read the left wrist at `atWatch` and bring it back after the hold. */
export function checkWatch(
  context: IAutoMovieMotionHumanActionContext,
): ReturnType<typeof compileFaceGesture> {
  const hand = admitHumanEntryFreeHand(context, { side: "left", axis: "hand" });
  if (!hand.success) return hand;
  const task = handToFace.plan({
      ...context,
      params: {
        hand: "left",
        kind: {
          type: "row",
          row: {
            region: null,
            effector: {
              surface: "wrist",
              shape: "relaxed",
              // The watch face lies on the back of the wrist.
              facing: "-palm",
              along: "fingers",
            },
            kind: "hold",
            count: 1,
            hold: 1.5,
            tangent: "across",
            head: 20,
            at: "atWatch",
          },
        },
      },
    });
  return compileFaceGesture(context, task, { decisive: "atWatch" });
}
