import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGroup,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRandom,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGesture } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGesture";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { retimeHumanPart } from "../prepared-motion-travel/retimeHumanPart";
import type { GroupReactionPhase } from "./GroupReactionPhase";
import { groupReactionSettled } from "./groupReactionSettled";
import { prepareGroupLook } from "./prepareGroupLook";
import { prepareGroupRefusal } from "./prepareGroupRefusal";
import { prepareGroupUnfocused } from "./prepareGroupUnfocused";

/** Prepare a cue's staggered gesture against an entered support and live focus. */
export function prepareGroupReaction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGroup.IReaction>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const { reaction, target }: IAutoMovieMotionHumanGroup.IReaction = context.params;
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
  const gestureStroke: ReturnType<typeof AutoMovieMotionHumanGesture.prepareStroke> =
    AutoMovieMotionHumanGesture.prepareStroke(
      strokeContext,
      strokeContext.params,
    );
  if (!gestureStroke.success) return gestureStroke;
  const stroke: IAutoMovieMotionHumanGesture.IPreparedStroke = gestureStroke.value;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<GroupReactionPhase>> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "waiting", length: delay, fixed: true, event: false },
        { name: "reaction", length: stroke.phases.end, fixed: true },
        { name: "reactionSettled", length: 0.35, fixed: true },
      ],
    },
  );
  const warnings: IAutoMovieMotionError[] = [
    ...(gestureStroke.warnings ?? []),
    ...(clock.warnings ?? []),
  ];
  if (!clock.success) return warnings.length === 0 ? clock : { ...clock, warnings };
  const phases: IAutoMovieMotionHumanPhases<GroupReactionPhase | "start" | "end"> = clock.value;
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const entered: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(strokeContext, { phases: stroke.phases });
  const bound: ReturnType<typeof stroke.bind> = stroke.bind(stroke.phases, [
    entered,
  ]);
  if (!bound.success)
    return withTimingWarnings(prepareGroupRefusal(context, { clocks: [phases], parts: [base, bound] }));
  warnings.push(...(bound.warnings ?? []));
  const changed: IAutoMovieMotionHumanPreparedPart = bound.value.part;
  const placed: ReturnType<typeof retimeHumanPart> = retimeHumanPart({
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
  if (!placed.success)
    return withTimingWarnings(prepareGroupRefusal(context, { clocks: [phases], parts: [base, placed] }));
  warnings.push(...(placed.warnings ?? []));
  const focus: IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> =
    AutoMovieMotionHumanFrame.of(context, { target });
  if (!focus.success)
    return withTimingWarnings(prepareGroupUnfocused(context, {
      clocks: [phases],
      parts: [base, placed.value, focus],
      interrupts: groupReactionSettled(),
    }));
  warnings.push(...(focus.warnings ?? []));
  return withTimingWarnings(prepareGroupLook(context, {
    clocks: [phases],
    parts: [base, placed.value],
    operands: [
      {
        type: "lookAt",
        props: {
          start: "start",
          end: "end",
          target: focus.value,
          recruit: reaction === "deject" ? "head" : "auto",
          track: "live",
          fall: 0,
        },
      },
    ],
    interrupts: groupReactionSettled(),
  }));

  function withTimingWarnings(
    action: ReturnType<typeof prepareGroupLook>,
  ): ReturnType<typeof prepareGroupLook> {
    return withContactWarnings(action, { warnings });
  }
}
