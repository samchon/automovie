/**
 * A place on an arch in plan: lateral, depth forward of the ends' line, unit
 * tangent and outward normal.
 */
export interface IHumanMouthArchStep {
  /**
   * Lateral place, mm.
   */
  lateral: number;

  /**
   * Depth forward of the ends' line, mm.
   */
  depth: number;

  /**
   * Unit tangent `[lateral, depth]`.
   */
  along: [number, number];

  /**
   * Unit outward normal `[lateral, depth]`.
   */
  out: [number, number];
}
