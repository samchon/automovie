import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPairTable } from "./IPairTable";
import { openContext } from "./openContext";
import { pairLinks } from "./pairLinks";
import { preparePairTable } from "./preparePairTable";

/** List the pairs of links that count over a time, one entry for each part of it with the same gaps. */
export function listStages(
  { interval: { start, end }, pieces, prepared, schedule, staging }: AutoMovieKinematicsClearanceMeasuring.IDuring,
): readonly AutoMovieKinematicsClearanceMeasuring.IStage[] {
  const { during, moves, times }: IPairTable = preparePairTable(openContext({ staging, schedule, pieces }), prepared.rules, [start, end]);
  return times
    .filter((time) => start <= time.start && time.end <= end)
    .map((time) => ({ until: time.end, pairs: pairLinks(during(time), moves, prepared.first) }));
}
