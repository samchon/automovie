import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKiss,
} from "@automovie/interface";

import { performLayered } from "../layered-action/performLayered";
import { HUMAN_KISS_HOLD } from "./HUMAN_KISS_HOLD";
import { HUMAN_KISS_INTERRUPTS } from "./HUMAN_KISS_INTERRUPTS";
import { HUMAN_KISS_MOUTH } from "./HUMAN_KISS_MOUTH";
import type { KissPhase } from "./KissPhase";
import { bringMouth } from "./bringMouth";
import { playKissHand } from "./playKissHand";
import { timeKiss } from "./timeKiss";

/** Bring the mouth to a partner's region, or share the kiss of a presented hand. */
export function playKiss(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanKiss.IParams = context.params;
  if (p.handRole !== undefined) return playKissHand(context, p.handRole);
  const target: IAutoMovieMotionFrameTarget = {
    type: "site",
    entity: p.partner,
    site: p.region,
  };
  return performLayered<KissPhase | "start" | "end">(context, {
    family: "kiss",
    decisive: "contact",
    interrupts: HUMAN_KISS_INTERRUPTS,
    timing: {
      ...timeKiss(
        {
          type: "transport",
          reach: { type: "frames", from: HUMAN_KISS_MOUTH, to: target },
        },
        p.hold ?? HUMAN_KISS_HOLD,
      ),
      ...(p.manner === undefined ? {} : { manner: p.manner }),
    },
    body: [bringMouth(p, target)],
  });
}
