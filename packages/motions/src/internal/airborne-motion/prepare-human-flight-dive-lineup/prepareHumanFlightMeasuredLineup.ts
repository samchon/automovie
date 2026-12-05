import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import type { ILineupFlight as IPrepareHumanFlightDiveLineupLineupFlight } from "./ILineupFlight";
import type { PlaceLineup as PrepareHumanFlightDiveLineupPlaceLineup } from "./PlaceLineup";
import { prepareLineupReader } from "./prepareLineupReader";
import { prepareHipOffset } from "./prepareHipOffset";

/** Prepare the dry line-up from a measured takeoff and a marker envelope. */
export function prepareHumanFlightMeasuredLineup(
  body: IAutoMovieMotionHumanBody,
  flight: IPrepareHumanFlightDiveLineupLineupFlight,
  certify: (hips: IAutoMovieVector3, time: number) => void,
): PrepareHumanFlightDiveLineupPlaceLineup {
  return prepareLineupReader(
    flight,
    prepareHipOffset(body).pose,
    undefined,
    certify,
  );
}
