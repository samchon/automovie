import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieProductionCheck,
} from "@automovie/interface";

/** Whether a sample lies at the second or in the half-open frames of a capture check. */
export function isChosenTime(
  at: IAutoMovieProductionCheck.ICaptureTime,
  time: IAutoMovieInspectionDiagnostics.ITime,
): boolean {
  return at.type === "second"
    ? time.filmTime === at.second
    : time.outputFrame !== undefined &&
        at.fromFrame <= time.outputFrame &&
        time.outputFrame < at.endFrame;
}
