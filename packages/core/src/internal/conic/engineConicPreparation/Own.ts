/** Eight endpoint values of one preparation, indexed by guide and side. */
export interface Own<T> {
  /** Curvature from the previous quarter's reflected final end. */
  before: T[];

  /** Curvature from the next quarter's initial end. */
  after: T[];
}
