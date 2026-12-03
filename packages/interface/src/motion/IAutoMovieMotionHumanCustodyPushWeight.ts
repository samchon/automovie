/** A resistance computed from what the carrier weighs and rolls or slides on. */
export interface IAutoMovieMotionHumanCustodyPushWeight {
  /** The variant's tag. */
  type: "weight";

  /** The load on the carrier, kilograms, beyond its own mass. */
  load: number;

  /** The rolling or sliding resistance coefficient, 0 or more. */
  coefficient: number;
}
