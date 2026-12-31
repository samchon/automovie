import type { IAutoMovieRigContents } from "./IAutoMovieRigContents";
import type { IAutoMovieRigFlow } from "./IAutoMovieRigFlow";
import type { IAutoMovieRigForm } from "./IAutoMovieRigForm";
import type { IAutoMovieRigMass } from "./IAutoMovieRigMass";
import type { IAutoMovieRigSolid } from "./IAutoMovieRigSolid";

/** One rigid link, whose frame is the child frame of its joint. */
export interface IAutoMovieRigLink {
  /** Id among links, sites and loose parts. */
  readonly id: string;

  /**
   * Its mass, with its contents as they are at rest. `null` states that it is
   * unknown, and a solve that weighs the link assumes one and warns. A link
   * without mass states 0 kilograms.
   */
  readonly mass: IAutoMovieRigMass | null;

  /** What its rooms hold while channels fill and empty them. Absent, its mass never changes. */
  readonly contents?: readonly IAutoMovieRigContents[];

  /**
   * Its solids in link axes. An empty list states that the link has no extent,
   * so nothing can meet it.
   */
  readonly solids: readonly IAutoMovieRigSolid[];

  /**
   * Greatest distance by which the drawn surface stands outside the solids,
   * metres. A distance between solids is only known up to it. Absent, it is not
   * known, and no statement about what is drawn follows from the solids.
   *
   * @minimum 0
   */
  readonly drawn?: number;

  /**
   * How a fluid pushes it. Absent, published numbers for its solids count, and
   * the report names them with their error.
   */
  readonly flow?: IAutoMovieRigFlow;

  /**
   * Solids that change with a rig channel (from an authored part form with `follows`).
   * Absent, {@link solids} stays fixed at rest.
   */
  readonly forms?: readonly IAutoMovieRigForm[];
}
