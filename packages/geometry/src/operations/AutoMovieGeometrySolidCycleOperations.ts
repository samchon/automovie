import type { ISolidCyclePrepared as internalISolidCyclePrepared } from "../internal/solid-cycle/ISolidCyclePrepared";
import { prepareSolidCycleChart as internalPrepareSolidCycleChart } from "../internal/solid-cycle/prepareSolidCycleChart";
import { solidCycleCentre as internalSolidCycleCentre } from "../internal/solid-cycle/solidCycleCentre";
import { solidCycleCopy as internalSolidCycleCopy } from "../internal/solid-cycle/solidCycleCopy";
import { solidCycleDivide as internalSolidCycleDivide } from "../internal/solid-cycle/solidCycleDivide";
import { solidCycleFoot as internalSolidCycleFoot } from "../internal/solid-cycle/solidCycleFoot";
import { solidCycleHeld as internalSolidCycleHeld } from "../internal/solid-cycle/solidCycleHeld";
import { solidCyclePiece as internalSolidCyclePiece } from "../internal/solid-cycle/solidCyclePiece";
import { solidCyclePrepare as internalSolidCyclePrepare } from "../internal/solid-cycle/solidCyclePrepare";
import { solidCyclePreparePolyline as internalSolidCyclePreparePolyline } from "../internal/solid-cycle/solidCyclePreparePolyline";
import { solidCycleRead as internalSolidCycleRead } from "../internal/solid-cycle/solidCycleRead";
import { solidCycleReadPolyline as internalSolidCycleReadPolyline } from "../internal/solid-cycle/solidCycleReadPolyline";
import { solidCycleShift as internalSolidCycleShift } from "../internal/solid-cycle/solidCycleShift";

/** Shared solid cycle operations. */
export namespace AutoMovieGeometrySolidCycleOperations {
  export type ISolidCyclePrepared = internalISolidCyclePrepared;
  export const prepareSolidCycleChart = internalPrepareSolidCycleChart;
  export const solidCycleCentre = internalSolidCycleCentre;
  export const solidCycleCopy = internalSolidCycleCopy;
  export const solidCycleDivide = internalSolidCycleDivide;
  export const solidCycleFoot = internalSolidCycleFoot;
  export const solidCycleHeld = internalSolidCycleHeld;
  export const solidCyclePiece = internalSolidCyclePiece;
  export const solidCyclePrepare = internalSolidCyclePrepare;
  export const solidCyclePreparePolyline = internalSolidCyclePreparePolyline;
  export const solidCycleRead = internalSolidCycleRead;
  export const solidCycleReadPolyline = internalSolidCycleReadPolyline;
  export const solidCycleShift = internalSolidCycleShift;
}
