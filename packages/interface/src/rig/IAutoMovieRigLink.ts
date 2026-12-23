import type { IAutoMovieRigMass } from "./IAutoMovieRigMass";
import type { IAutoMovieRigSolid } from "./IAutoMovieRigSolid";

/** One rigid link, whose frame is the child frame of its joint. */
export interface IAutoMovieRigLink {
  /** Id among links, sites and loose parts. */
  readonly id: string;

  /**
   * Its mass. `null` states that it is unknown, and a solve that weighs the
   * link refuses. A link without mass states 0 kilograms.
   */
  readonly mass: IAutoMovieRigMass | null;

  /**
   * Its solids in link axes. An empty list states that the link has no extent,
   * so nothing can meet it.
   */
  readonly solids: readonly IAutoMovieRigSolid[];
}
