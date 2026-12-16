/** The point in the original evaluation at which an operation is reached. */
export type MotionStage =
  | "admission"
  | "binding"
  | "placement"
  | "settlement"
  | "interval"
  | "sample";
