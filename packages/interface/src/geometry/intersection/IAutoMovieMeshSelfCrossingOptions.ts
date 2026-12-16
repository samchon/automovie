/**
 * Controls one self measurement of a posed mesh: the crossing predicate's
 * interior margin and the reach within which facing triangles are reported.
 */
export interface IAutoMovieMeshSelfCrossingOptions {
  /**
   * Dimensionless margin applied to segment and triangle interior
   * coordinates of the crossing predicate. Omission uses zero.
   *
   * @minimum 0
   * @exclusiveMaximum 0.5
   */
  interiorTolerance?: number;

  /**
   * Nonnegative reach in metres within which two triangles that face each
   * other and do not cross are reported. Omission or zero reports none.
   *
   * @minimum 0
   */
  margin?: number;

  /**
   * Consume facing pairs during traversal. Each pair arrives once, with
   * the smaller triangle ordinal first and the distance in metres. The
   * traversal order is unspecified. When supplied, the returned facing
   * list is empty. Crossings are still collected and sorted.
   */
  onFacing?: (triangle: number, other: number, distance: number) => void;
}
