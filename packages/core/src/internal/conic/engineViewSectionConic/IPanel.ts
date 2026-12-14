/**
 * An invocation-owned pending native panel with its already computed
 * integral.
 */
export interface IPanel {
  /**
   * Native interval's first parameter.
   */
  a: number;

  /**
   * Native interval's last parameter.
   */
  b: number;

  /**
   * Already evaluated coarse integral, source length units.
   */
  coarse: number;

  /**
   * This panel's share of the estimated error target, same unit.
   */
  tolerance: number;

  /**
   * Existing subdivision depth.
   */
  depth: number;
}
