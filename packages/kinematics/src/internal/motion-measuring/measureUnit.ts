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
  let inner: IMeasureReader = reader;
  let order: number = 0;
  while (inner.type === "rate") {
    inner = inner.of;
    ++order;
  }
  let unit: AutoMovieStagingUnit;
  switch (inner.type) {
    case "angle":
      unit = "deg";
      break;
    case "direction":
      unit = inner.direction.startsWith("turn") ? "deg" : "m";
      break;
    case "speed":
      unit = inner.turning ? "deg/s" : "m/s";
      break;
    case "coordinate":
      unit = staging.bodies[inner.use.body]!.rig.coordinates[inner.use.coordinates[0]!]!.unit;
      break;
    case "load":
      unit = "N";
      break;
    case "cover":
    case "effort":
      unit = "share";
      break;
    case "volume":
      unit = "m3";
      break;
    case "comfort":
      unit = "1";
      break;
    case "power":
      unit = "W";
      break;
    case "distance":
    case "slip":
    case "travel":
    case "solids":
    case "support":
      unit = "m";
      break;
  }
  return order === 0 ? unit : rateUnit(unit, order);
}
