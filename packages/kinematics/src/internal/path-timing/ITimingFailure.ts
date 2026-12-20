/** Index identifies the offending stage, constraint or synchronized member. */
export interface ITimingFailure {
  readonly success: false;
  readonly type: "input" | "timing" | "deadline" | "uncertain" | "service" | "origin";
  readonly index: number;
}
