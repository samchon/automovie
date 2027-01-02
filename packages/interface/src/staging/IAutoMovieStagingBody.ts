import type { IAutoMovieCompilerNode } from "../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieCompilerReference } from "../compiler/IAutoMovieCompilerReference";
import type { IAutoMovieDeclaration } from "../compiler/IAutoMovieDeclaration";
import type { IAutoMovieRig } from "../rig/IAutoMovieRig";
import type { IAutoMovieStagingBodyStart } from "./IAutoMovieStagingBodyStart";
import type { IAutoMovieStagingLayer } from "./IAutoMovieStagingLayer";
import type { IAutoMovieInstantReference } from "./term/IAutoMovieInstantReference";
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
   * Where it is when it begins to exist. Without an explicit start or an
   * inherited state, a replacement starts at its placement. Otherwise its first
   * relation or path may place it. A body that nothing places stands at the
   * origin of the world, with a finding.
   */
  readonly start?: IAutoMovieStagingBodyStart;

  /**
   * The placement of the environment that this body stands for. Its picture, its
   * obstacle and its light at rest are then not used. Absent, it is a body of its
   * own. In a standalone staging exactly one named environment body must
   * supply the occurrence. The first claim takes it. A missing, ambiguous or
   * already claimed occurrence gives a finding and leaves this body independent.
   */
  readonly replaces?: IAutoMovieStagingBody.IPlacement;

  /**
   * When it exists. Outside this time no reader gets a state of it, and nothing
   * meets it. Absent, it exists from begin to end.
   */
  readonly exists?: IAutoMovieStagingInterval;

  /**
   * Whether its root stays fixed at `start` unless an explicit carrier or path moves it.
   * Absent or false, the root still holds its incoming placement unless an authored statement
   * writes it; animation never moves a root by weight or simulation.
   */
  readonly fixed?: boolean;

  /**
   * Ids of loose parts that shall be simulated, such as a rope that is thrown or a cloth
   * that drops.
   *
   * Until simulation begins, a part that is not named moves by no mechanics of its own. Where links hold it, it
   * follows them with a lag, also where something may touch it, a fluid or a field reaches
   * it, or a statement gives it another shape. Where nothing holds it, it stands on the root
   * in the shape in which its asset rests. Loose joints keep the values that the staging
   * gives them. Simulation begins when a fitting starts or a statement holds the matter
   * of a part at a frame, pushes it by a force or cuts it.
   */
  readonly simulates?: readonly string[];

  /**
   * Timed supports for simulated sheets. Omission and an empty list supply none.
   * If intervals overlap for one sheet, the first applies and the conflict is reported.
   * Without a usable fit the sheet continues under its other constraints with a finding.
   */
  readonly fittings?: readonly IAutoMovieStagingBody.IFitting[];

  /**
   * Whether its simulated parts come to rest before they begin, such as a cloth that hangs
   * over a chair from the first moment on. Absent or false, they begin in the shape in which
   * their asset rests.
   */
  readonly settles?: boolean;

  /** Matter that lies over its links, such as foam, snow or plaster. Absent, there is none. */
  readonly layers?: readonly IAutoMovieStagingLayer[];
}

export namespace IAutoMovieStagingBody {
  /** A sheet follows a fitted surface while keeping its contacts and motion at release. */
  export interface IFitting {
    /** Id of the simulated sheet on this rig. */
    readonly part: string;

    /** Id of the fitted layer on the same declaration, with the sheet's sewn topology. */
    readonly layer: string;

    /** Id of the staging body whose pose places the fitted surface in the world. */
    readonly carrier: string;

    /** Half-open interval on the staging clock. */
    readonly during: IAutoMovieStagingInterval;

    /**
     * Seconds from the start of the interval to draw the incoming sheet to the fit.
     * Must fit within the interval. Omission or zero requires the fit from the start.
     *
     * @minimum 0
     */
    readonly closes?: number;

    /** Authored location for findings. Otherwise use the enclosing body's location. */
    readonly location?: IAutoMovieCompilerNode["location"];
  }

  /** A placed model of an environment. */
  export interface IPlacement {
    /** Path segments from the environment's root to the placed model. */
    readonly path: readonly [string, ...string[]];

    /**
     * Selections in the enclosing repeats, from 0 and from outside to inside.
     * Empty outside repeats.
     */
    readonly iterations: readonly number[];

    /**
     * Optional instant at which this body replaces the static environment
     * placement or released wall piece (#8818). Absent replaces from the start
     * of the staging.
     */
    readonly from?: IAutoMovieInstantReference;
  }
}
