/** Capture a production subject or stills from an encoded video file. */
export interface IAutoMovieCaptureCommand {
  /** Select the capture option reader and host. */
  command: "capture";

  /** Remaining tokens in order. Capture validates them during execution. */
  args: string[];
}
