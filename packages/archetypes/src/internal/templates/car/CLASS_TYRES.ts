import type { CarDimension } from "./CarDimension";
import type { CarKind } from "./CarKind";
import { RANGER_TYRES } from "./RANGER_TYRES";
import { TRANSIT_TYRES } from "./TRANSIT_TYRES";

export const CLASS_TYRES: Readonly<Partial<Record<CarKind | "own", Readonly<Record<string, Readonly<Partial<Record<CarDimension, number>>>>>>>> = {
  van: TRANSIT_TYRES,
  pickup: RANGER_TYRES,
};
