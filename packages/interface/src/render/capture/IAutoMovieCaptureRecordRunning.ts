/** The record of a capture still writing its files. */
export interface IAutoMovieCaptureRecordRunning {
  /** Written before the first file; the capture has not finished. */
  state: "running";
  /** Every file name the capture may write in its folder. */
  files: string[];
}
