import type { IConstructionSourceSlot as internalIConstructionSourceSlot } from "../internal/solid-construction/IConstructionSourceSlot";
import { admitConstruction as internalAdmitConstruction } from "../internal/solid-construction/admitConstruction";
import { isOnSolidChartSegment as internalIsOnSolidChartSegment } from "../internal/solid-construction/isOnSolidChartSegment";
import { parameterConstructionViews as internalParameterConstructionViews } from "../internal/solid-construction/parameterConstructionViews";
import { partConstructionViews as internalPartConstructionViews } from "../internal/solid-construction/partConstructionViews";
import { pointConstructionViews as internalPointConstructionViews } from "../internal/solid-construction/pointConstructionViews";
import { restoreConstructionState as internalRestoreConstructionState } from "../internal/solid-construction/restoreConstructionState";
import { snapConstructionState as internalSnapConstructionState } from "../internal/solid-construction/snapConstructionState";

/** Shared solid construction operations. */
export namespace AutoMovieGeometrySolidConstructionOperations {
  export const admitConstruction = internalAdmitConstruction;
  export type IConstructionSourceSlot = internalIConstructionSourceSlot;
  export const isOnSolidChartSegment = internalIsOnSolidChartSegment;
  export const parameterConstructionViews = internalParameterConstructionViews;
  export const partConstructionViews = internalPartConstructionViews;
  export const pointConstructionViews = internalPointConstructionViews;
  export const restoreConstructionState = internalRestoreConstructionState;
  export const snapConstructionState = internalSnapConstructionState;
}
