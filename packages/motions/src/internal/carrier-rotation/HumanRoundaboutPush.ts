import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlayground,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";

/**
 * Run alongside a roundabout pushing one grab bar: the walk on the ground
 * (`AutoMovieMotionHumanBase.travel`, sized by `route`) with the named hand
 * closing on the bar `REACH` seconds into the walk and holding it where the
 * turning disc carries it at every second (`AutoMovieMotionHumanGrip.on`, the
 * hand following the moving site through one planned arm). The disc stays
 * where its own motion has it: the hand braces on the bar and never takes it.
 *
 * Instants: `start`, `push` (the hand closed on the bar) and `end`.
 * Parameter context: The standing entry, the walk's path, the disc and the bar.
 * Returns: The act.
 * When the disc lacks the bar, as `Grip.on` refuses its site, or the walk
 * refuses its path.
 */
export function HumanRoundaboutPush(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlayground.IRoundaboutPushParams>,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  const {
    to,
    via,
    on,
    bar,
    hand,
  }: IAutoMovieMotionHumanPlayground.IRoundaboutPushParams = context.params;
  // The walk arrives on its own heading, through the given points.
  const route: IAutoMovieMotionHumanBase.IRoute = {
    target: world(to),
    arrivalFacing: "path",
    ...(via === undefined ? {} : { via: via.map(world) }),
  };
  const { duration: seconds } = AutoMovieMotionHumanBase.route(context, route);
  // The hand takes the bar early in the walk, within its first half on a walk
  // shorter than twice `REACH`, so both phases last.
  const reach: number = Math.min(REACH, seconds / 2);
  const phases: IAutoMovieMotionHumanPhases<"reach" | "push" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "reach", length: reach, fixed: true, event: false },
        { name: "push", length: seconds - reach, fixed: true },
      ],
    });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.travel(context, {
      ...route,
      phases,
      start: "start",
      end: "end",
    });
  return {
    phases,
    base,
    parts: [
      AutoMovieMotionHumanGrip.on(context, {
        phases,
        target: { type: "site", entity: on, site: bar },
        side: hand,
        start: "start",
        time: "push",
        take: false,
        beneath: base,
      }),
    ],
  };
}

/**
 * A world point as a frame target, unturned.
 */
function world(point: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: { position: point, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

/**
 * Seconds over which the hand reaches the bar at the walk's start (provisional
 * staging).
 */
const REACH: number = 0.4;
