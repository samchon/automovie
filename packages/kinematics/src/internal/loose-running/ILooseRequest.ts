import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";

/** Loose things that are run together, with what they wait for and what waits for them. */
export interface ILooseRequest extends AutoMovieKinematicsStretchOrder.IRequest {
  /** What moves by itself in it. */
  readonly members: readonly ILooseRequest.IMember[];

  /**
   * Second from which its members are simulated, as `simulatedFrom` tells it for all runs of the request.
   * Absent, a run asks for it itself.
   */
  readonly forced?: number;
}
export namespace ILooseRequest {
  /** One thing that moves by itself for a time. */
  export interface IMember {
    /** A loose part, or a whole body whose root nothing leads. */
    readonly part: AutoMoviePhysicsLooseSimulation.IPart;

    /** Number of the moment at which it comes free. */
    readonly from: number;

    /** Number of the moment at which something leads it again, or at which it ends. */
    readonly to: number;

    /**
     * Ids of the joints that a change releases for this time. Its part is then the one behind the loose
     * parts of the rig, and only `releaseJoints` writes it into a rig. Absent, nothing is released.
     */
    readonly joints?: readonly string[];
  }
}
