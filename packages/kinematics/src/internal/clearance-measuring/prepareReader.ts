import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import { seenSeconds } from "../motion-measuring/seenSeconds";
import type { IPairTable } from "./IPairTable";
import { listStages } from "./listStages";
import { openContext } from "./openContext";
import { pairsNear } from "./pairsNear";
import { preparePairTable } from "./preparePairTable";

/** Make the table of gaps of a movement once, for every second that is asked of it. */
export function prepareReader(
  movement: AutoMovieKinematicsClearanceMeasuring.IMovement,
): AutoMovieKinematicsClearanceMeasuring.IReader {
  const { prepared } = movement;
  const table: IPairTable = preparePairTable(
    openContext(movement),
    prepared.rules,
  );
  // Pre-prepared per-interval LinkTravel cache so `at(t)` never re-prepares tracks on every call.
  const travelCache: Map<
    IAutoMovieMotionInterval,
    {
      readonly travel: AutoMovieKinematicsLinkTravel.ITravel;
      readonly places: Float64Array;
      readonly secondBuf: Float64Array;
    }
  > = new Map();
  return {
    at: (props) => pairsNear(movement, table, props, travelCache),
    during: (interval) => listStages(table, prepared.first, interval),
    seconds: (interval) => seenSeconds(interval, []),
  };
}
