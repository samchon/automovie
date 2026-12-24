import type {
  AutoMovieStagingUnit,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IMeasureReader } from "./IMeasureReader";
import { rateUnit } from "./rateUnit";

/** The unit of a measure, or `null` for a rate that the contract does not have. */
export function measureUnit(
  staging: IAutoMovieResolvedStaging,
  reader: IMeasureReader,
): AutoMovieStagingUnit | null {
  switch (reader.type) {
    case "angle":
      return "deg";
    case "direction":
      return reader.direction.startsWith("turn") ? "deg" : "m";
    case "speed":
      return reader.turning ? "deg/s" : "m/s";
    case "coordinate":
      return staging.bodies[reader.use.body]!.rig.coordinates[reader.use.coordinates[0]!]!.unit;
    case "load":
      return "N";
    case "cover":
    case "effort":
      return "share";
    case "volume":
      return "m3";
    case "comfort":
      return "1";
    case "power":
      return "W";
    case "rate": {
      let [inner, order]: [IMeasureReader, number] = [reader.of, 1];
      for (; inner.type === "rate"; ++order) inner = inner.of;
      const unit: AutoMovieStagingUnit | null = measureUnit(staging, inner);
      return unit && rateUnit(unit, order);
    }
    case "distance":
    case "slip":
    case "travel":
    case "solids":
    case "support":
      return "m";
  }
}
