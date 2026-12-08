import type {
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IImmersionClock as IPrepareHumanFlightWaterImmersionImmersionClock } from "./IImmersionClock";
import type { IImmersionEntry as IPrepareHumanFlightWaterImmersionImmersionEntry } from "./IImmersionEntry";
import { prepareImmersion } from "./prepareImmersion";

/** Bind the measured wrist entry to a fixed-shape terminal flight and immersion. */
export function prepare(
  release: number,
  entry: IPrepareHumanFlightWaterImmersionImmersionEntry,
  markers: IAutoMovieResolvedBones,
  wristHeight: number,
): IAutoMovieMotionHumanFlight.IWaterEntryPrepared["prepareImmersion"] {
  return function prepare<Instant extends string>(
    props: IAutoMovieMotionHumanFlight.IWaterImmersion<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { phases }: IAutoMovieMotionHumanFlight.IWaterImmersion<Instant> = props;
    const clock: IPrepareHumanFlightWaterImmersionImmersionClock = {
      start: phases.time(props.start),
      stop: phases.time(props.stop),
      end: phases.end,
    };
    return prepareImmersion(release, entry, clock, {
      lead: "wrist",
      markers,
      wristHeight,
    });
  };
}
