/** Physical interpretation of a whole resource or one named projection. */
export interface IMotionProjection {
  /** First stage with this field, independent of later projections of the same input. */
  readonly stage?: "prepare" | "segment" | "live";
  /** Whole records retain their domain-specific units and validation rules. */
  readonly unit:
    | "scalar" | "seconds" | "label" | "metres" | "metres-per-second"
    | "metres-per-second-squared" | "direction" | "ratio" | "record"
    | "degrees" | "unit-quaternion" | "rigid-transform";
  /** Frame of the operand, retaining mixed records without guessing a frame. */
  readonly space: "none" | "world" | "surface" | "mixed" | "channel";
  /** Clock or interval source. The owner supplies the actual extent when known. */
  readonly scope: "none" | "instant" | "flight" | "action" | "trajectory" | "window";
}
