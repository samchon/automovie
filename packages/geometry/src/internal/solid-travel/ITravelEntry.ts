import type { IMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";

/** Entry in seconds, separate from the first reportable strict witness. */
export interface ITravelEntry {
  readonly low: number;
  readonly high: number;
  /** Exact entry centre minus square root of square, for a linear sphere sweep. */
  readonly centre?: IMotionKeyFraction;
  readonly square?: IMotionKeyFraction;
  /** Null when the strict interval holds no readable witness. */
  readonly time: number | null;
  /** The witness is usable but the preceding interval is still open. */
  readonly unresolved?: boolean;
  readonly gap?: number;
}
