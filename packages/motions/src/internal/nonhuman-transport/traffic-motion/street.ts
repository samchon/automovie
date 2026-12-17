import {
  AutoMovieCoreMotionPath,
  AutoMovieCoreMotionTraffic,
} from "@automovie/core";

import type { AutoMovieMotionTraffic } from "../../../primitives/entity/vehicle/AutoMovieMotionTraffic";

/**
 * Stage traffic on the routes of existing lane trajectories.
 *
 * @see {@link AutoMovieCoreMotionTraffic.prepare} for driving behaviour and admission.
 * @see {@link https://dev.epicgames.com/documentation/en-us/unreal-engine/city-sample-project-unreal-engine-demonstration | Unreal City Sample, traffic on a lane network}
 */
export function street(
  props: AutoMovieMotionTraffic.IStreet,
): AutoMovieMotionTraffic.IResult {
  const lanes: AutoMovieCoreMotionTraffic.ILane[] = props.lanes.map(
    (
      { trajectory, ...lane }: AutoMovieMotionTraffic.ILane,
    ): AutoMovieCoreMotionTraffic.ILane => ({
      ...lane,
      path: AutoMovieCoreMotionPath.fromPlan(trajectory),
    }),
  );
  return AutoMovieCoreMotionTraffic.prepare({ ...props, lanes });
}
