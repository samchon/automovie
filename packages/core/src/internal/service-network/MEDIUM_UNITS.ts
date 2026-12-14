import type {
  AutoMovieServiceMedium,
  AutoMovieServiceUnit,
} from "@automovie/interface";

/**
 * Which units each medium may be measured in; `other` accepts any of them.
 */
export const MEDIUM_UNITS: Record<
  AutoMovieServiceMedium,
  readonly AutoMovieServiceUnit[]
> = {
  "cold-water": ["cubic-meter-per-second"],
  "hot-water": ["cubic-meter-per-second"],
  "waste-water": ["cubic-meter-per-second"],
  "fire-water": ["cubic-meter-per-second"],
  "vent-air": ["cubic-meter-per-second"],
  "supply-air": ["cubic-meter-per-second"],
  "return-air": ["cubic-meter-per-second"],
  "exhaust-air": ["cubic-meter-per-second"],
  "electric-power": ["watt", "ampere"],
  "data-signal": ["bit-per-second"],
  "control-signal": ["dimensionless"],
  other: [
    "cubic-meter-per-second",
    "watt",
    "ampere",
    "bit-per-second",
    "dimensionless",
  ],
};
