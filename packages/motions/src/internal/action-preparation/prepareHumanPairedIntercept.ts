import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { prepareStageCatch } from "../../internal/prop-interception/prepareStageCatch";
import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import type { IHumanPlan } from "../../internal/action-preparation/IHumanPlan";
import { planHumanAction } from "../../internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";

/** Bind the staged spherical reception and the base it takes over. */
export function prepareHumanPairedIntercept(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanIntercept.IPaired,
): IAutoMovieMotionHumanIntercept.IPreparedPaired {
  const carried: boolean = context.carrier !== undefined;
  if (!carried) {
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    AutoMovieMotionHumanEntry.planted(context);
  }
  AutoMovieMotionHumanEntry.free(context, { side: "left", axis: "hands" });
  AutoMovieMotionHumanEntry.free(context, { side: "right", axis: "hands" });
  const { partner, ball, intercept }: IAutoMovieMotionHumanIntercept.IPaired = props;
  const { plan, launch } = prepareStageCatch({
    ...context,
    params: { partner, ball, intercept, hands: "two" },
  });
  if (launch.sphere === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "ball",
      value: ball,
      reason: "a paired catch needs a spherical launch",
      fix: "use a launch that declares the ball's sphere",
    });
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
    phases,
    base,
    part: prepareHumanPlan(
      { ...motion, events: [], contacts: [] },
      {
        name: "stageCatch.palms",
        channels,
        start: reach,
        end: plan.end,
      },
    ),
  };
}
