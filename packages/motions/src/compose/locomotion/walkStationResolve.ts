import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanWalkStation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFormation } from "../../ensemble/internal/HumanFormation";
import { WALK_STATION_SPACING } from "../../internal/locomotion/WALK_STATION_SPACING";
import { prepareWalkStationPoint } from "./prepareWalkStationPoint";
import { walkStationRests } from "./walkStationRests";

/*
 * A walk's context with a station resolved into its way: `to` the slot where
 * the frame comes to rest and `via` the slot's way from the action's start,
 * its corners kept `SPACING` apart. A context without a station is returned
 * as it is.
 * Parameter context: The walk's context.
 * Returns: The context the stepping plan reads.
 * When the station ends before the action starts, or a
 * guide frame's station names no end.
 */
export function walkStationResolve<
  P extends IAutoMovieMotionHumanWalkStation.IStationed,
>(
  context: IAutoMovieMotionHumanActionContext<P>,
): IAutoMovieMotionHumanActionContext<P> {
  const station: IAutoMovieMotionHumanFormation.IStation | undefined =
    context.params.station;
  if (station === undefined) return context;
  const { offset: start }: IAutoMovieMotionHumanActionContext<P> = context;
  const end: number = walkStationRests(context, station);
  // The slot's way at the formation's sampling, each point the member's dressed place there.
  const point: (t: number) => IAutoMovieVector3 = prepareWalkStationPoint(
    context,
    station,
  );
  const samples: IAutoMovieMotionHumanFormation.ISample[] = [];
  const count: number =
    end > start ? Math.ceil((end - start) / HumanFormation.SAMPLE - 1e-9) : 0;
  for (let k: number = 0; k <= count; ++k) {
    const t: number =
      k === count ? Math.max(start, end) : start + k * HumanFormation.SAMPLE;
    samples.push({ time: t, ...point(t) });
  }
  const last: IAutoMovieMotionHumanFormation.ISample =
    samples[samples.length - 1]!;
  const via: IAutoMovieVector3[] = [];
  let kept: IAutoMovieVector3 = context.entry.posture.root;
  for (const s of samples.slice(0, -1))
    if (
      Math.hypot(s.x - kept.x, s.z - kept.z) >= WALK_STATION_SPACING &&
      Math.hypot(last.x - s.x, last.z - s.z) >= WALK_STATION_SPACING
    ) {
      kept = { x: s.x, y: 0, z: s.z };
      via.push(kept);
    }
  return {
    ...context,
    params: {
      ...context.params,
      to: { x: last.x, y: 0, z: last.z },
      ...(via.length === 0 ? {} : { via }),
    },
  };
}
