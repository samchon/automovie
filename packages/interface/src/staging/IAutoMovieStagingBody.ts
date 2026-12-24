import type { IAutoMovieCompilerNode } from "../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieCompilerReference } from "../compiler/IAutoMovieCompilerReference";
import type { IAutoMovieDeclaration } from "../compiler/IAutoMovieDeclaration";
import type { IAutoMovieRig } from "../rig/IAutoMovieRig";
import type { IAutoMovieStagingBodyStart } from "./IAutoMovieStagingBodyStart";
import type { IAutoMovieStagingLayer } from "./IAutoMovieStagingLayer";
import type { IAutoMovieStagingInterval } from "./term/IAutoMovieStagingInterval";

/** One body of a staging. */
export interface IAutoMovieStagingBody extends IAutoMovieCompilerNode {
  /**
   * Its rig, or another declaration of the module. The package that owns such a
   * declaration makes the rig from it. A body for which there is no rig is left out
   * with the statements that need it, and a finding names it.
   */
  readonly rig:
    | IAutoMovieRig
    | IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>;

  /**
   * Where it is when it begins to exist. Absent, its first relation or path
   * places it. A body that nothing places stands at the origin of the world, with a
   * finding.
   */
  readonly start?: IAutoMovieStagingBodyStart;

  /**
   * The placement of the environment that this body stands for. Its picture, its
   * obstacle and its light at rest are then not used. Absent, it is a body of its
   * own.
   */
  readonly replaces?: IAutoMovieStagingBody.IPlacement;

  /**
   * When it exists. Outside this time no reader gets a state of it, and nothing
   * meets it. Absent, it exists from begin to end.
   */
  readonly exists?: IAutoMovieStagingInterval;

  /**
   * Whether its root stays where `start` puts it unless a statement moves it.
   * Absent or false, the root moves by weight and by what holds it.
   */
  readonly fixed?: boolean;

  /**
   * Ids of loose parts that shall be simulated.
   *
   * A part that is only carried follows with a lag, also where something may touch it, a
   * fluid or a field reaches it, or a statement gives it another shape. Absent, only those
   * are simulated of which something is asked that a lag cannot tell: a part that a frame
   * holds or a force pushes, one that is cut, joints, and a part that nothing holds.
   */
  readonly simulates?: readonly string[];

  /** Matter that lies over its links, such as foam, snow or plaster. Absent, there is none. */
  readonly layers?: readonly IAutoMovieStagingLayer[];
}

export namespace IAutoMovieStagingBody {
  /** A placed model of an environment. */
  export interface IPlacement {
    /** Path segments from the environment's root to the placed model. */
    readonly path: readonly [string, ...string[]];

    /**
     * Selections in the enclosing repeats, from 0 and from outside to inside.
     * Empty outside repeats.
     */
    readonly iterations: readonly number[];
  }
}
