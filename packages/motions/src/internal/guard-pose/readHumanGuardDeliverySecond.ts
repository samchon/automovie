import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanGuard,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import {
  AutoMovieMotionHumanVariation,
} from "../../authoring/AutoMovieMotionHumanVariation";
import { readHumanGuardStance } from "./readHumanGuardStance";

/** Read delivery timing on the current stance and entry family. */
export function readHumanGuardDeliverySecond(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGuard.IDelivery,
): number {
  const from: IAutoMovieMotionHumanEntryState.IFrom | undefined =
    context.entry.from;
  if (from !== undefined && from.family === props.family) {
    const contact: number =
      from.motion.events.find(
        (event: IAutoMovieMotionEvent): boolean =>
          event.name === props.contact,
      )?.time ?? from.share * from.motion.end;
    return Math.max(
      props.least,
      AutoMovieMotionHumanVariation.quantity(context, {
        range: props.same ? props.intervals.same : props.intervals.alternating,
      }).value - Math.max(0, from.share * from.motion.end - contact),
    );
  }
  function way(side: AutoMovieHumanSide): number {
    return AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: `${side}Arm`,
      side,
      target: props.target,
      effector: { type: "hand", side, surface: "fist" },
    })(0).distance;
  }
  const rear: number = way(readHumanGuardStance(context).rear);
  const lone: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: props.lone,
  }).value;
  return rear > 0 ? (lone * way(props.side)) / rear : lone;
}
