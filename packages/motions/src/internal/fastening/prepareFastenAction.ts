import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFasten,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { FASTEN } from "./FASTEN";
import type { FastenPhase } from "./FastenPhase";

/** Lay the timed pinch, slider stroke and return on the displayed fastener. */
export function prepareFastenAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFasten>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { fastener, direction, steady, duration } = context.params;
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const pinched: IAutoMovieMotionFrameTargetSite =
    fastener.type === "zip" ? fastener.pull[0] : fastener.button;
  const reach: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareDistance>> = AutoMovieMotionHumanFrame.prepareDistance(context, {
    from: { type: "link", link: `${side}Hand` },
    to: pinched,
  })(0);
  if (!reach.success) return reach;
  const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<FastenPhase>> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        {
          name: "approach",
          length: { type: "aimed", reach: reach.value, target: 0 },
          event: false,
        },
        { name: "stroke", length: duration },
        { name: "relax", length: { type: "transport", reach: reach.value } },
      ],
    },
  );
  if (!timed.success) return withContactWarnings(timed, reach);
  const phases: IAutoMovieMotionHumanPhases<"start" | FastenPhase | "end"> = timed.value;
  return withContactWarnings(
    FASTEN(context, {
      clocks: [phases],
      operands: [
        {
          type: "handFasten",
          props: {
            side,
            fastener,
            ...(direction === undefined ? {} : { direction }),
            ...(steady === undefined ? {} : { steady }),
            start: "start",
            time: "stroke",
            holdEnd: "relax",
            end: "end",
          },
        },
      ],
    }),
    reach,
    timed,
  );
}
