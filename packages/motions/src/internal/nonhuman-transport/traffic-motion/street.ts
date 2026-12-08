import {
  AutoMovieEngineMotionPath,
  AutoMovieEngineMotionTraffic,
} from "@automovie/engine";

import type { AutoMovieMotionTraffic } from "../../../entity/AutoMovieMotionTraffic";

/**
 * Stage traffic on the routes of existing lane trajectories.
 *
 * @see {@link AutoMovieEngineMotionTraffic.prepare} for driving behaviour and admission.
 * @see {@link https://dev.epicgames.com/documentation/en-us/unreal-engine/city-sample-project-unreal-engine-demonstration | Unreal City Sample, traffic on a lane network}
 */
export function street(props: AutoMovieMotionTraffic.IStreet): AutoMovieMotionTraffic.IResult {
  const lanes: AutoMovieEngineMotionTraffic.ILane[] = props.lanes.map(
    ({ trajectory, ...lane }: AutoMovieMotionTraffic.ILane): AutoMovieEngineMotionTraffic.ILane => ({
      ...lane,
      path: AutoMovieEngineMotionPath.fromPlan(trajectory),
    }),
  );
  return AutoMovieEngineMotionTraffic.prepare({ ...props, lanes });
}
