import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";

/**
 * A joint's run from one value to another among the things that could stop it,
 * such as a lid closing on what its case holds.
 */
export interface IAutoMovieCompiledModelSweep {
  /** Where the run starts, in the joint's unit: degrees or metres. */
  from: number;

  /** Where it ends. */
  to: number;

  /** The other joints' values through the run; at rest when absent. */
  state?: Readonly<Partial<Record<string, number>>>;

  /** What stands still in the model's space while the joint runs. */
  obstacles: readonly IAutoMovieCompiledModelSweep.IObstacle[];

  /**
   * What stands on the model's sites. A site the joint tips must hold its load
   * by itself, as a closed cavity, a socket or a hook does.
   */
  loads?: readonly IAutoMovieCompiledModelSweep.ILoad[];
}

export namespace IAutoMovieCompiledModelSweep {
  /** A still thing near the joint. */
  export interface IObstacle {
    /** Names it in the answer. */
    id: string;

    /** Its frame in the model's space. */
    pose: IAutoMovieRigidTransform;

    /** Its solids in that frame. */
    shapes: readonly IAutoMoviePhysicalShape[];
  }

  /** A thing on one of the model's sites. */
  export interface ILoad {
    /** Names it in a refusal. */
    id: string;

    /** The site's id. */
    site: string;
  }

  /** The first contact of a run. */
  export interface IBlock {
    /** The joint's value there, within a tenth of a millimetre of touching. */
    travel: number;

    /** The moving part. */
    part: string;

    /** The obstacle it meets. */
    obstacle: string;

    /** Id of the obstacle's solid. */
    shape: string;
  }
}
