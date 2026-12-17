import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

/** A retained hand can take the prop when its independent path stops. */
export function continuesHumanDrive(
  grip: IAutoMovieMotionHumanPerformanceState.IGrip,
  drive: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan,
): boolean {
  return (
    grip.retained === true &&
    grip.start < drive.end &&
    drive.end < grip.end
  );
}
