import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGroup,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRandom,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGesture } from "../../authoring/AutoMovieMotionHumanGesture";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { retimeHumanPart } from "../prepared-motion-travel/retimeHumanPart";

/** Prepare a cue's staggered gesture against an entered support and live focus. */
export function prepareGroupReaction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGroup.IReaction>,
): IAutoMovieMotionHumanPrepared {
  const { reaction, target } = context.params;
  const gesture: Record<IAutoMovieMotionHumanGroup.IReaction["reaction"], IAutoMovieMotionHumanGesture.IParams["kind"]> = {
    cheer: "cheer",
    deject: "slump",
    startle: "shrug",
    brace: "stopPalm",
    applaud: "clap",
  };
  const random: IAutoMovieRandom = context.random("group-reaction");
  // The staging campaign's provisional reaction stagger, in seconds.
  const delay: number = 0.06 + 0.22 * random.float(0);
  const strokeContext: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGesture.IParams> = {
    ...context,
    offset: context.offset + delay,
    params: {
      kind: gesture[reaction],
      count: reaction === "applaud" ? 2 : 1,
      effort: { weight: -0.4 + 0.8 * random.float(1) },
    },
  };
  const stroke: IAutoMovieMotionHumanGesture.IPreparedStroke =
    AutoMovieMotionHumanGesture.prepareStroke(strokeContext, strokeContext.params);
  const phases: IAutoMovieMotionHumanPhases<"waiting" | "reaction" | "reactionSettled" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "waiting", length: delay, fixed: true, event: false },
        { name: "reaction", length: stroke.phases.end, fixed: true },
        { name: "reactionSettled", length: 0.35, fixed: true },
      ],
    });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const entered: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(strokeContext, { phases: stroke.phases });
  const changed: IAutoMovieMotionHumanPreparedPart =
    stroke.bind(stroke.phases, [entered]).part;
  const placed: IAutoMovieMotionHumanPreparedPart = retimeHumanPart({
    ...changed,
    // The enclosing action carries the entered support through all phases.
    contacts: [],
    ...(base.ends === undefined ? {} : { ends: base.ends }),
  }, {
    offset: delay,
    scale: 1,
    sourceEnd: stroke.phases.end,
    targetEnd: phases.end,
  });
  const watching: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base, placed]);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      placed,
      AutoMovieMotionHumanLook.at(watching, {
        phases,
        start: "start",
        end: "end",
        target: AutoMovieMotionHumanFrame.of(context, { target }),
        recruit: reaction === "deject" ? "head" : "auto",
        track: "live",
        fall: 0,
      }),
    ],
    decisive: "reaction",
    overlay: true,
    interrupts: {
      any: [{ window: { start: "reactionSettled", end: 1 }, kind: "inertialize", entry: 0 }],
    },
  });
}
