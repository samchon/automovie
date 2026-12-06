/*
 * One fixed coordinate of a finite rectangular domain side.
 */
export interface ISolidMeshDomainSide {
  /*
   * Coordinate held fixed on this side.
   */
  axis: 0 | 1;
  /*
   * Index of that coordinate in its source grid.
   */
  index: number;
}
