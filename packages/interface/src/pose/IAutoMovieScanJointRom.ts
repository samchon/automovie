/**
 * What a fault is measured on: one clinical axis, or the combined swing.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then that joint replaces this type,
 *   and a clinical word is the label of a coordinate.
 */
export namespace IAutoMovieScanJointRom {
  /**
   * What a fault is measured on: one clinical axis, or the combined swing.
   *
   * A closed union of the three clinical axes and their combined swing, one
   * literal for each reported check. The gate maps it to a message and audits
   * to a fault location; it remains exhaustively checkable rather than string.
   */
  export type Part = "flexion" | "abduction" | "twist" | "swing";
}
