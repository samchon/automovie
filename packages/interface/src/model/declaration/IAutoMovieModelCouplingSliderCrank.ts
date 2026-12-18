/**
 * A crank turned by a slider through a rod, as an umbrella's ribs are by its
 * runner.
 *
 * The slider runs along a straight line through the crank's axis. At rest the
 * crank points down that line at the slider; the slider's travel counts toward
 * the axis. The crank states its range.
 *
 * Follows the `slidercrank` transmission of MuJoCo (`engine_core_smooth.c`).
 */
export interface IAutoMovieModelCouplingSliderCrank {
  /** Discriminator. */
  type: "slider-crank";

  /** The slider's joint id. */
  id: string;

  /**
   * Length of the crank, metres.
   *
   * @exclusiveMinimum 0
   */
  crank: number;

  /**
   * Length of the rod between the crank's end and the slider, metres.
   *
   * @exclusiveMinimum 0
   */
  rod: number;

  /**
   * Degrees of the crank between two rows of the published table. The ends of
   * its range are rows too.
   *
   * @exclusiveMinimum 0
   */
  step: number;

  /** Whether a state may name the crank instead of the slider. */
  reversible?: boolean;
}
