import type { prepareAxis } from "./prepareAxis";

export interface IRoundContact {
  kind: "sphere" | "capsule";
  radius: number;
  /** Centre in the parent frame, before adding its world translation. */
  offset: Float64Array;
  axis: ReturnType<typeof prepareAxis>;
  turns: Float64Array;
}
