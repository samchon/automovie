import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanScene,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { humanSurfaceBoardRide } from "../../ground-contact/surface-motion/humanSurfaceBoardRide";
import { admitBindings } from "./admitBindings";
import { admitEdge } from "./admitEdge";
import { prepareWinterPlan } from "./prepareWinterPlan";

/**
 * A board ride admitted with each foot on its binding and one chosen edge on
 * the snow at `edgeAt`. It publishes `edge` at that second.
 */
export function snowboardRide(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.ISnowboardRide>,
): IAutoMovieMotionHumanPrepared {
  const {
    edge,
    edgeAt,
    snow,
    ...ride
  }: IAutoMovieMotionHumanScene.ISnowboardRide = context.params;
  if (edgeAt <= 0 || edgeAt >= ride.duration)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "edgeAt",
      value: edgeAt,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: ride.duration,
        unit: "s",
      },
      reason: "the edge change falls inside the ride",
      fix: "set the edge between the ride's start and end",
    });
  const board: IAutoMovieMotionHumanPropReader = context.prop(ride.on);
  admitBindings(context, board);
  admitEdge(board, edge, context.offset + edgeAt, snow);
  const plan: IAutoMovieMotionHumanActionPlan =
    humanSurfaceBoardRide.plan({ ...context, params: ride });
  return prepareWinterPlan(context, humanSurfaceBoardRide, plan, {
    name: "edge",
    time: edgeAt,
  });
}
