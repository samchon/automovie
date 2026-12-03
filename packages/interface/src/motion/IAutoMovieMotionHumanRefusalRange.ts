/** A numeric range; an open end is null. */
export interface IAutoMovieMotionHumanRefusalRange {
  /** The discriminator. */
  kind: "range";

  /** The least accepted value, or null when unbounded below. */
  minimum: number | null;

  /** The greatest accepted value, or null when unbounded above. */
  maximum: number | null;

  /** The unit of both ends (`m`, `s`, `degrees`), or empty for a pure number. */
  unit: string;

  /** Whether only whole numbers are accepted. */
  whole?: boolean;

  /** Which ends are excluded from the range; both are included when absent. */
  open?: "minimum" | "maximum" | "both";
}
