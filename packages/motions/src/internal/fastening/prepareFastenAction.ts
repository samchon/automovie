import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFasten,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";

/** Lay the timed pinch, slider stroke and return on the displayed fastener. */
export function prepareFastenAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFasten>,
): IAutoMovieMotionHumanPrepared {
  const { fastener, direction, steady, duration } = context.params;
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const pinched: IAutoMovieMotionFrameTargetSite =
    fastener.type === "zip" ? fastener.pull[0] : fastener.button;
  const reach: number = AutoMovieMotionHumanFrame.prepareDistance(context, {
    from: { type: "link", link: `${side}Hand` },
    to: pinched,
  })(0);
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "approach" | "stroke" | "relax" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "approach",
        length: { type: "aimed", reach, target: 0 },
        event: false,
      },
      { name: "stroke", length: duration },
      { name: "relax", length: { type: "transport", reach } },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    family: "fasten",
    interrupts: {
      any: [
        { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanHand.fasten(context, {
        phases,
        side,
        fastener,
        ...(direction === undefined ? {} : { direction }),
        ...(steady === undefined ? {} : { steady }),
        start: "start",
        time: "stroke",
        holdEnd: "relax",
        end: "end",
      }),
    ],
    decisive: "fastened",
  });
}
