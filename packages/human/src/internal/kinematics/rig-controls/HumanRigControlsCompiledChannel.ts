/**
 * Body-independent compiled paths derived once from the single canonical table.
 */
export interface HumanRigControlsCompiledChannel {
  /**
   * Expanded own-side clinical path.
   */
  path: string;
  /**
   * Registered FK joint identity.
   */
  bone: string;
  /**
   * Cached object traversal; no input pose or result is retained.
   */
  parts: readonly string[];
  /**
   * Canonical lower bound in the row's declared unit.
   */
  minimum: number;
  /**
   * Canonical upper bound in the row's declared unit.
   */
  maximum: number;
}
