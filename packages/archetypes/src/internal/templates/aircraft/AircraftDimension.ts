import type { AircraftDrawnDimension } from "./AircraftDrawnDimension";
import type { AircraftFormDimension } from "./AircraftFormDimension";

export type AircraftDimension = AircraftDrawnDimension | AircraftFormDimension | "chord";
