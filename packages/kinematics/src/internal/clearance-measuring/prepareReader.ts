import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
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
  return {
    at: (props) => pairsNear(movement, table, props),
    during: (interval) => listStages(table, prepared.first, interval),
    seconds: (interval) => seenSeconds(interval, []),
  };
}
