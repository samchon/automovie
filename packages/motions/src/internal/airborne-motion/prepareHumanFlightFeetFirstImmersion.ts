import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { joinHumanParts } from "../part-composition/joinHumanParts";
import { measureHumanFlightFeetFirstImmersion } from "./measureHumanFlightFeetFirstImmersion";
import { prepareHumanFlightMeasuredLineup } from "./prepare-human-flight-dive-lineup/prepareHumanFlightMeasuredLineup";
import { prepareHumanFlightMeasuredImmersion } from "./prepare-human-flight-water-immersion/prepareHumanFlightMeasuredImmersion";

/** Bind both display stages to the same measured foot crossing and placed line-up. */
export function prepareHumanFlightFeetFirstImmersion(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IFeetFirstWaterEntry,
  resolveSupportHeight: () => number,
): IAutoMovieMotionHumanFlight.IPreparedFeetFirstWaterEntry {
  const { release } = props;
  const { entry, takeoff, certifyLineup, highestGap, admitPatch } =
    measureHumanFlightFeetFirstImmersion(context, props, resolveSupportHeight);
  const rootFromHips: IAutoMovieVector3 =
    AutoMovieEngineVector3.subtract(entry.posture.root, entry.hips);
  const placeLineup: ReturnType<typeof prepareHumanFlightMeasuredLineup> =
    prepareHumanFlightMeasuredLineup(
      context.body,
      {
        release,
        takeoff,
        shape: entry.posture,
        hipsAt: entry.hipsAt,
        entryTime: entry.time,
        finalOffset: rootFromHips,
      },
      certifyLineup,
    );

  return { entry, prepareImmersion };

  function prepareImmersion<Instant extends string>(
    props: IAutoMovieMotionHumanFlight.IFeetFirstWaterImmersion<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { phases, keys } = props;
    const start: number = phases.time(props.start);
    const stop: number = phases.time(props.stop);
    const startHips: IAutoMovieVector3 = entry.hipsAt(start);
    const dry: IAutoMovieMotionHumanPreparedPart = placeLineup(
      start,
      keys?.map(({ time, posture }) => ({ time: phases.time(time), posture })),
      startHips,
    );
    const wet: IAutoMovieMotionHumanPreparedPart =
      prepareHumanFlightMeasuredImmersion(
        release,
        entry,
        { start, stop, end: phases.end },
        { highestGap, startHips, rootFromHips, admitStop: admitPatch },
      );
    return joinHumanParts([dry, wet]);
  }
}
