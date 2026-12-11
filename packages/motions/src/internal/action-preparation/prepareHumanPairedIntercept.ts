import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { prepareStageCatch } from "../prop-interception/prepareStageCatch";
import type { IHumanPlan } from "./IHumanPlan";
import { planHumanAction } from "./planHumanAction";
import { prepareHumanPlan } from "./prepareHumanPlan";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";

/** Bind the staged spherical reception and the base it takes over. */
export function prepareHumanPairedIntercept(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanIntercept.IPaired,
): IAutoMovieResult<IAutoMovieMotionHumanIntercept.IPreparedPaired, IAutoMovieMotionError, Omit<IAutoMovieMotionHumanIntercept.IPreparedPaired, "part"> | null> {
  const carried: boolean = context.carrier !== undefined;
  if (!carried) {
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    AutoMovieMotionHumanEntry.planted(context);
  }
  AutoMovieMotionHumanEntry.free(context, { side: "left", axis: "hands" });
  AutoMovieMotionHumanEntry.free(context, { side: "right", axis: "hands" });
  const { partner, ball, intercept }: IAutoMovieMotionHumanIntercept.IPaired = props;
  const staged = prepareStageCatch({
    ...context,
    params: { partner, ball, intercept, hands: "two" },
  });
  if (!staged.success) {
    if (staged.value === null) return { ...staged, value: null };
    const motion = planHumanAction(staged.value, context);
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "waiting", length: motion.end, fixed: true, event: false }],
    });
    return { ...staged, value: { phases, base: prepareHumanPlan(motion) } };
  }
  const { plan, launch } = staged.value;
  if (launch.sphere === undefined)
    return { success: false, value: null, errors: [toHumanMotionError({
      kind: "affordance",
      axis: "ball",
      value: ball,
      reason: "a paired catch needs a spherical launch",
      fix: "use a launch that declares the ball's sphere",
    })] };
  const fitted: IAutoMovieMotionHumanActionPlan = plan.prepare?.() ?? plan;
  // The trajectory preparation supplies the readers. The staged plan owns
  // the hands and their capture receipts.
  const motion: IHumanPlan = planHumanAction(
    {
      ...fitted,
      ...(plan.hands === undefined ? {} : { hands: plan.hands }),
      ...(plan.holds === undefined ? {} : { holds: plan.holds }),
    },
    {},
  );
  const events: IAutoMovieMotionHumanCatchObject.IPlan["events"] = plan.events;
  const reach: number = events[0]!.time;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "waiting", length: { type: "at", time: reach }, event: false },
        ...events.map(
          (event: IAutoMovieMotionEvent, i: number): IAutoMovieMotionHumanPhases.IPhase => ({
            name: event.name,
            length: { type: "at", time: events[i + 1]?.time ?? plan.end },
          }),
        ),
      ],
    });
  const channels: readonly AutoMovieMotionHumanChannel[] = [
    "leftArm",
    "leftHand",
    "rightArm",
    "rightHand",
  ];
  const entered: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const base: IAutoMovieMotionHumanPreparedPart = carried
    ? entered
    : {
        ...entered,
        // The entered joints rank after the fitted posture track. End the
        // arm and digit writers as the reach takes over those channels.
        tracks: entered.tracks.flatMap(
          (track: IAutoMovieMotionHumanPreparedTrack): IAutoMovieMotionHumanPreparedTrack[] => {
            if (
              track.type !== "joint" ||
              !channels.includes(motionHumanChannel(track.bone))
            )
              return [track];
            return reach > track.start ? [{ ...track, end: reach }] : [];
          },
        ),
      };
  return {
    success: true,
    value: {
      phases,
      base,
      part: prepareHumanPlan(
        { ...motion, events: [], contacts: [] },
        { name: "stageCatch.palms", channels, start: reach, end: plan.end },
      ),
    },
  };
}
