/** A circular path and the stop plane have no common point. */
export class MissedPlane extends RangeError {
  public constructor() {
    super("The point's circle misses the plane");
  }
}
