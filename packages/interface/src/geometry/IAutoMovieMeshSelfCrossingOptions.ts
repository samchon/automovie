/**
 * Controls one self measurement of a posed mesh: the crossing predicate's
 * interior margin and the reach within which facing triangles are reported.
 */
export interface IAutoMovieMeshSelfCrossingOptions {
  /**
   * Dimensionless margin in [0, 0.5) applied to segment and triangle interior
   * coordinates of the crossing predicate. Omission uses zero.
   */
  interiorTolerance?: number;

  /**
   * Nonnegative reach in metres within which two triangles that face each
   * other and do not cross are reported in `facing`. Omission or zero reports
   * none.
   */
  margin?: number;
}
