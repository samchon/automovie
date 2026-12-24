/** What turns behind the way of its lead: a round side behind its axis of steering, or a body behind the point that leads it. Angles are radians about the normal of the touch. */
export interface IRollHeading {
  /** Direction in which the round side rolls, away from its touch toward the lead. */
  readonly angle: number;

  /** Direction in which the lead goes. */
  readonly way: number;

  /** Its speed along the plane, metres per second. */
  readonly speed: number;

  /** Metres along that direction from the touch to the lead, 0 where the tolerance sees none. */
  readonly trail: number;

  /** Coordinate that turns the direction, or -1 for the root. */
  readonly coordinate: number;

  /** Changes of all coordinates that turn the direction by one radian, or `null` for the root. */
  readonly change: Float64Array | null;
}
