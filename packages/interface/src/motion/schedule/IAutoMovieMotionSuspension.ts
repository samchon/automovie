/**
 * The modes in which a body sways on its springs, each a damped oscillator about
 * the place where the acceleration of its carrier would hold it at rest.
 */
export namespace IAutoMovieMotionSuspension {
  /** A rotational mode of the body on its springs: pitch or roll. */
  export interface IRotation {
    /**
     * The mode's undamped natural frequency, hertz; positive.
     *
     * @exclusiveMinimum 0
     */
    frequency: number;

    /**
     * Its damping ratio; nonnegative.
     *
     * @minimum 0
     */
    damping: number;

    /**
     * The steady angle per standard gravity of acceleration, degrees per g:
     * the vehicle-dynamics pitch or roll gradient. A body of mass `m` with its
     * centre `h` metres above the axis on springs of rate `k` newton metres
     * per radian has `m h g / k` radians per g.
     */
    gradient: number;
  }

  /** The body's vertical mode on its springs. */
  export interface IHeave {
    /**
     * The mode's undamped natural frequency, hertz; positive.
     *
     * @exclusiveMinimum 0
     */
    frequency: number;

    /**
     * Its damping ratio; nonnegative.
     *
     * @minimum 0
     */
    damping: number;
  }
}
