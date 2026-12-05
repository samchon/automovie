/*
 * The trunk's pitch across a steep face's edge: a trajectory pitches its root with
 * each leg's grade the moment the root crosses into the leg, which on a steep
 * face would swing the whole body about the root at once and sweep the
 * hindquarters and tail into the ground behind; a horse instead pitches with
 * the line between its fore and hind support, from the moment its fores cross
 * the edge to the moment its hinds do.
 */
/**
 * One edge between two legs' grades.
 */
export interface IEquineEdgeEdge {
  /**
   * The edge's trajectory distance, metres.
   */
  at: number;
  /**
   * The trajectory's pitch before the edge, degrees, positive nose-down.
   */
  before: number;
  /**
   * The trajectory's pitch after the edge, degrees, positive nose-down.
   */
  after: number;
  /**
   * How far ahead of the root the fore hooves stand, metres.
   */
  ahead: number;
  /**
   * How far behind the root the hind hooves stand, metres.
   */
  behind: number;
}
