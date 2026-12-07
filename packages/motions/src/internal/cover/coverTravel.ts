import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";

/**
 * Walk `route` in one fixed `move` phase on the route's own gait clock and
 * plants, citing the cover `defaults` it read.
 */
export function coverTravel(
  context: IAutoMovieMotionHumanActionContext,
  route: IAutoMovieMotionHumanBase.IRoute,
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[],
): IAutoMovieMotionHumanPrepared {
  const { duration: seconds } = AutoMovieMotionHumanBase.route(context, route);
  const phases: IAutoMovieMotionHumanPhases<"move" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "move", length: seconds, fixed: true, event: false }],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    yields: [],
    phases,
    base: AutoMovieMotionHumanBase.travel(context, {
      ...route,
      phases,
      start: "start",
      end: "end",
    }),
    parts: defaults.length === 0 ? [] : [prepareHumanPart({ defaults })],
  });
}
