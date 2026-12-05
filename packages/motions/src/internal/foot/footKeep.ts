import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanFoot, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanEntryState, IAutoMovieHumanLimbGoal } from "@automovie/interface";
import { prepareLiveHumanLegGoal as prepareHumanLegGoal } from "../pool-transitions/prepareLiveHumanLegGoal";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";

import { forward } from "./forward";

/**
 * Keeps a foot's existing floor plant until a named release.
 */
export function footKeep<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFoot.IKeep<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time("start");
  const end: number = props.phases.time(props.end);
  forward(props.end, start, end);
  const foot: IAutoMovieMotionHumanEntryState.IFoot =
    props.side === "left"
      ? context.entry.feet.left
      : context.entry.feet.right;
  const support: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    context.entry.supports.find(
      (entry: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        entry.part === `${props.side}Foot` &&
        entry.kind === "plant" &&
        entry.support.kind === "ground",
    );
  if (!foot.planted || support === undefined) return prepareHumanPart({});
  const goal: IAutoMovieHumanLimbGoal = prepareHumanLegGoal(
    context.body,
    props.side,
  )(context.entry.posture, foot, true);
  return prepareHumanPart({
    tracks: [
      prepareHumanLimbTrack({
        body: context.body,
        limb: `${props.side}Leg`,
        start,
        end,
        command: "AutoMovieMotionHumanFoot.keep",
        ...(context.work === undefined ? {} : { work: context.work }),
        keys: [start, end].map(
          (time: number): IHumanLimbKey => ({
            type: "stop",
            time,
            goal: { ...goal, rotation: foot.rotation },
            pose: context.entry.pose,
          }),
        ),
      }),
    ],
    contacts: [
      {
        ...support,
        start: start / props.phases.end,
        end: end / props.phases.end,
      },
    ],
  });
}
