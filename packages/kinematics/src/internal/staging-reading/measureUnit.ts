import type {
  AutoMovieStagingUnit,
  IAutoMovieStagingMeasure,
} from "@automovie/interface";

import { rateUnit } from "../motion-measuring/rateUnit";
import type { IReading } from "./IReading";
import { resolveCoordinate } from "./resolveCoordinate";

/** The unit of each measure that has one of its own. */
const UNITS: Readonly<Record<Exclude<IAutoMovieStagingMeasure["type"], "coordinate" | "rate">, AutoMovieStagingUnit>> = {
  distance: "m",
  angle: "deg",
  clearance: "m",
  comfort: "1",
  inside: "m",
  cover: "share",
  support: "m",
  slip: "m",
  travel: "m",
  load: "N",
  effort: "share",
  power: "W",
  volume: "m3",
};

/** The unit of a measure, or `null` for a rate that the contract does not have. An unknown coordinate counts as a turn. */
export function measureUnit(
  reading: IReading,
  measure: IAutoMovieStagingMeasure,
): AutoMovieStagingUnit | null {
  let order: number = 0;
  let inner: IAutoMovieStagingMeasure = measure;
  for (; inner.type === "rate"; inner = inner.of) ++order;
  if (inner.type !== "coordinate") return rateUnit(UNITS[inner.type], order);
  const use = resolveCoordinate(reading, [], inner.coordinate);
  return rateUnit(
    use === null
      ? "deg"
      : reading.rigs[use.body]!.coordinates[use.coordinates[0]!]!.unit,
    order,
  );
}
