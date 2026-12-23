import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMovieBuildingUnit } from "./IAutoMovieBuildingUnit";
import type { IAutoMovieBuiltBoundary } from "./IAutoMovieBuiltBoundary";
import type { IAutoMovieBuiltConnector } from "./IAutoMovieBuiltConnector";
import type { IAutoMovieBuiltElement } from "./IAutoMovieBuiltElement";
import type { IAutoMovieBuiltOpening } from "./IAutoMovieBuiltOpening";
import type { IAutoMovieBuiltPopulation } from "./IAutoMovieBuiltPopulation";
import type { IAutoMovieBuiltSpace } from "./IAutoMovieBuiltSpace";
import type { IAutoMovieBuiltSurface } from "./IAutoMovieBuiltSurface";

/**
 * A complete code-authored building work containing one or more building units.
 *
 * The record separates the visible element hierarchy from the logical space
 * hierarchy. A continuous hall may therefore contain named rooms, floors, an
 * attic and a double-height void without inventing walls. A stair, lift, ramp
 * or skybridge explicitly connects those spaces.
 *
 * This record owns building geometry, such as facade ladders, rails, external
 * stairs, balconies, roofs and helipads. Surrounding terrain, parks, sky and
 * natural water belong to the production world. Sun, season, orientation,
 * reference ground and neighbouring occluders are separate analysis context.
 * Open model/element data does not enforce that semantic ownership by
 * inspecting depicted content. An indoor water feature composes a separate
 * engine fluid domain with a building space, and open element kinds reuse the
 * same transform/model primitives across styles.
 *
 * Ordinary TypeScript produces the record; a building class may use loops,
 * parameters, and reusable parts. Lowering turns it into scene models, set
 * pieces and locomotion spaces. The scene space of logical space `s` is named
 * `${id}/${s}`, and the set piece of element `e` is `${id}/${e}`.
 *
 * @todo Waits for the engine's one root of a scene. Then that root replaces
 *   this type, and the topology of its spaces is an optional layer.
 */
export interface IAutoMovieBuiltEnvironment {
  /** Schema version. */
  version: 1;

  /** Non-blank stable identity of this environment. */
  id: string;

  /** All authored dimensions are measured in metres. */
  units: "meter";

  /**
   * Independently owned and independently placed building units in this work;
   * at least one.
   *
   * Ownership is total: every element and every logical space descends from
   * exactly one unit's roots, so nothing in the work is unattributed. A
   * skybridge is a work-owned relation between two units rather than a third
   * unit. Its connector may cross units, but its roots may not.
   *
   * @minItems 1
   */
  buildings: IAutoMovieBuildingUnit[];

  /** Models owned by the environment and cited by visible elements. */
  models: IAutoMovieModel[];

  /**
   * Compiler-owned runtime model ids cited by elements, including imported
   * external assets whose bytes source code cannot create. Each is non-blank,
   * listed once and distinct from every owned model id.
   */
  modelReferences: string[];

  /** Parent-local full-TRS hierarchy of visible and grouping elements. */
  elements: IAutoMovieBuiltElement[];

  /**
   * Compact repeated populations this work stages, each in one logical space.
   *
   * A repeated part such as thousands of roof slates is a population rather
   * than thousands of elements. Declaring it here lets a space answer for it. A
   * population placed only in the production world is invisible to this record.
   * A room asked what it holds would then answer with a small box that leaves
   * out its dominant geometry.
   *
   * Omitted is equivalent to an empty list.
   */
  populations?: IAutoMovieBuiltPopulation[];

  /**
   * Independently nested semantic partitions inside or on the building
   * envelope.
   */
  spaces: IAutoMovieBuiltSpace[];

  /** Physical or logical separations between spaces. */
  boundaries: IAutoMovieBuiltBoundary[];

  /** Passages cut through boundaries. */
  openings: IAutoMovieBuiltOpening[];

  /** Traversable relations such as stairs, lifts, ramps, and skybridges. */
  connectors: IAutoMovieBuiltConnector[];

  /** Ground and support patches assigned to logical spaces. */
  surfaces: IAutoMovieBuiltSurface[];

  /**
   * Surface ids on which locomotion is permitted; each names a {@link surfaces}
   * entry and appears once.
   */
  walkable: string[];
}

/**
 * Space support patches, operating members and the state selection used to
 * measure a built environment.
 */
export namespace IAutoMovieBuiltEnvironment {
  /**
   * One support patch reported for a logical space.
   *
   * Support and walkability are separate facts: a patch may carry a prop
   * without being somewhere a performer may walk.
   */
  export interface ISpaceSurface {
    /** Id of the space that owns the patch: the asked one or a descendant. */
    space: string;

    /** Stable surface id of the patch, as the lowered stage space cites it. */
    surface: string;

    /** Whether {@link IAutoMovieBuiltEnvironment.walkable} lists the patch. */
    walkable: boolean;
  }

  /** A record member that may carry an operation with named states. */
  export type IOperatingMember =
    | IAutoMovieBuiltOpening
    | IAutoMovieBuiltConnector;

  /**
   * Which operating state to stage when measuring element world matrices.
   *
   * A string selects that state name on every operation that declares it; an
   * operation without it stays at rest. A function chooses a state name per
   * member, and `null` keeps that member at rest.
   */
  export type StateSelection =
    | string
    | ((member: IOperatingMember) => string | null);
}
