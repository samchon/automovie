/** A located reason one side or row of lashes cannot be generated. */
export interface IHumanLashDiagnostic {
  /** The wearer's side. */
  side: "left" | "right";

  /** The lid, or null for a fault of the whole side. */
  row: "upper" | "lower" | null;

  /**
   * The faulty input or derived quantity, such as
   * `$input.lashPair.left.length` or `$skin.eyelid.right.upper.anterior`.
   */
  path: string;

  /** A body vertex at the fault, or null when no single vertex locates it. */
  vertex: number | null;

  /** What is wrong. */
  reason: string;
}
