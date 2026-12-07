/**
 * An oar's measures and its lift's angles, worked from the boat's dimensions.
 */
export interface IBoatOarsGeometry {
  /**
   * Between the oarlocks' pivots, metres: the beam, the oarlocks standing on
   * the gunwale at the widest beam.
   */
  span: number;

  /**
   * The pivot above the water, metres.
   */
  pivot: number;

  /**
   * The oar from its handle's end to the pivot, metres.
   */
  inboard: number;

  /**
   * The oar from the pivot to its blade's tip, metres.
   */
  outboard: number;

  /**
   * The oar's angle below level at rest, the blade at its working depth with
   * its top edge at the water, degrees.
   */
  rest: number;

  /**
   * The lift that brings the blade's lower edge to the water, degrees: the
   * catch's and the finish's.
   */
  touch: number;

  /**
   * The lift that clears the blade `CLEAR` above the water, degrees: the
   * recovery's and the lift's travel.
   */
  clear: number;
}
