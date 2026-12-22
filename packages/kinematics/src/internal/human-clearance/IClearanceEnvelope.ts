import type { MotionEnvelope } from "../performance/MotionEnvelope";

/** Each optional bound must include the entire placed motion over the interval. */
export interface IClearanceEnvelope extends Pick<MotionEnvelope, "bound"> {
  /** Maximum m/s over the complete assembly, including root transport and joint motion. */
  propSpeed?(prop: string, start: number, end: number): number | null;
}
