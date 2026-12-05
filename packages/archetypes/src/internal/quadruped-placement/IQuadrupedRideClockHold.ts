/**
 * An explicit interval in which the hoof clock stands still, or runs slower
 * or faster, while the trajectory keeps moving: a jump's flight, or an approach
 * whose strides lengthen or shorten to meet its takeoff.
 */
export interface IQuadrupedRideClockHold {
  /**
   * Film second the hoof clock stops, or starts to run at its changed rate.
   */
  start: number;

  /**
   * Seconds the hoof clock falls behind the film over the hold; negative only
   * with `over`, where it runs ahead.
   */
  duration: number;

  /**
   * Film seconds the hold is spread over, the hoof clock running at (over
   * ??duration) / over of the film's rate; a full stop of `duration` when
   * absent.
   */
  over?: number;
}
