import type { AutoMovieMotionCloth } from "../../../primitives/entity/prop/AutoMovieMotionCloth";
import type { IFixedAxisRotation } from "../prepareClothCapsuleRotation-operations/IFixedAxisRotation";

/** Inputs to the solver for translation with an optional fixed axis. */
export interface ICapsuleExchange<Link extends string>
  extends Omit<AutoMovieMotionCloth.ICapsuleExchange<Link>, "spin"> {
  /** Enable fixed-axis rotation and its contact response. Omit to hold the initial attitude. */
  readonly rotation?: IFixedAxisRotation;

  /**
   * Read the prop's prepared motion between keys after certifying every step
   * clear. `clear-translation` requires fixed attitude. `clear-fixed-axis`
   * requires a fixed world axis and follows the prop's release rates around
   * its moving center of mass. Omit to hold each pose.
   */
  readonly playback?: "clear-translation" | "clear-fixed-axis";
}
