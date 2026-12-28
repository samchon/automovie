import type {
  IAutoMovieCaptureRecord,
  IAutoMovieCaptureRecordDrawnCell,
} from "@automovie/interface";

/** The cells of a capture record that can show a check. */
export interface ICaptureSelection {
  readonly type: "cells";
  readonly capture: IAutoMovieCaptureRecord.IObserved;

  /** Drawn cells of the chosen times whose diagnostic was checked, in record order. */
  readonly cells: readonly IAutoMovieCaptureRecordDrawnCell[];
}
