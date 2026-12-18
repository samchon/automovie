import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHostageHold,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { performLayered } from "../layered-action/performLayered";

/** Step with the holder from the hold's closing until it lets go. */
export function playHostageHeld(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHostageHold.IHeld>,
): ReturnType<typeof performLayered> {
  const { partner, of }: IAutoMovieMotionHumanHostageHold.IHeld = context.params;
  return performLayered<"waiting" | "held" | "loosed" | "start" | "end">(
    context,
    {
      family: "hostageHeld",
      decisive: "held",
      interrupts: {},
      timing: {
        phases: [
          {
            name: "waiting",
            length: { type: "until", against: of, event: "held" },
            still: true,
            event: false,
          },
          {
            name: "held",
            length: { type: "until", against: of, event: "loosed" },
          },
          { name: "loosed", length: 0.5 },
        ],
      },
      body: [
        AutoMovieMotionHumanStep.follow({
          partner,
          anchor: of,
          start: "held",
          end: "loosed",
        }),
      ],
    },
  );
}
