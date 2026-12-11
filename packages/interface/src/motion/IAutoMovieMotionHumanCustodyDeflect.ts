/** A struck prop that rebounds off the striking effector's surface. */
export interface IAutoMovieMotionHumanCustodyDeflect {
  /** The variant's tag. */
  type: "deflect";

  /** The share of the normal speed kept, 0 to 1; the prop's own when absent. */
  restitution?: number;

  /** Require a sphere's exterior to meet the outward face at impact. */
  contact?: "sphere";
}
