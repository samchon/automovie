import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../action-channels/HUMAN_CHANNEL_ORDER";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanFlightRotation } from "../airborne-motion/prepareHumanFlightRotation";

/**
 * Fly with somersaults and twists: leave, close into a shape, open and touch.
 */
export function flightRotate<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IRotate<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const rotation = prepareHumanFlightRotation(context, props, {
      start,
      end,
      ...(props.closed === undefined
        ? {}
        : { closed: props.phases.time(props.closed) }),
      ...(props.open === undefined
        ? {}
        : { open: props.phases.time(props.open) }),
  });
  if (!rotation.success && rotation.value === null) return { ...rotation, value: null };
  const turn = rotation.value!;
  const value = prepareHumanPart({
    tracks: [{
      type: "posture",
      name: `flightRotate:${start}:${end}`,
      slot: 0,
      start,
      end: turn.end,
      over: true,
      channels: HUMAN_CHANNEL_ORDER,
      driven: HUMAN_CHANNEL_ORDER,
      read: turn.read,
    }],
    events: rotation.success ? [
      { name: "closed", time: turn.closed },
      { name: "apex", time: turn.apex },
      { name: "opened", time: turn.open },
    ].sort((a, b): number => a.time - b.time) : [],
    ...(rotation.success ? { ends: { kind: "airborne" as const } } : {}),
    flights: 1,
  });
  return { ...rotation, value };
}
