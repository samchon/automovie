/*
 * Eight invocation-local endpoint values, indexed by their guide and side.
 */
export interface Own<T> {
  /*
   * Curvature from the previous quarter's reflected final end.
   */
  before: T[];

  /*
   * Curvature from the next quarter's initial end.
   */
  after: T[];
}
