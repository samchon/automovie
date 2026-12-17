/** Posed centrelines of one side's lashes, in row then root order. */
export interface IHumanLashShafts {
  /** Points per lash, root first, three coordinates each, metres. */
  points: Float64Array;

  /**
   * Each lash's plane: the unit outward axis turned by its fan, then the
   * unit away axis, three coordinates each.
   */
  planes: Float64Array;
}
