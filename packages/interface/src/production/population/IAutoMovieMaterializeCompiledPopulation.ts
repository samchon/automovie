import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModel } from "../../model/IAutoMovieModel";
import type { IAutoMovieFormationMotion } from "../formation/IAutoMovieFormationMotion";
import type { IAutoMovieWorldDesign } from "../scene/IAutoMovieWorldDesign";
import type { IAutoMovieWorldSurface } from "../scene/IAutoMovieWorldSurface";
import type { IAutoMoviePopulationDesign } from "./IAutoMoviePopulationDesign";

/** Inputs of the compilation of populations. */
export namespace IAutoMovieMaterializeCompiledPopulation {
  /** Compiled place ground, ways, sites and clear obstacles bound to a population (#8817). */
  export interface IPlaceContext {
    /**
     * Compiled ground surfaces of the place, in their declared order. A population
     * that no surface of the world reaches stands on these, and its record keeps
     * those that reach it.
     */
    readonly surfaces?: readonly IAutoMovieWorldSurface[];
    /**
     * Named compiled site or seat transforms by path. A key joins the names with
     * `/`, after `%` in a name is written `%25` and `/` is written `%2F`. Seating
     * reads the frame of a site only when its choice of seats reaches that site.
     */
    readonly sites?: Pick<ReadonlyMap<string, IAutoMovieRigidTransform>, "get" | "keys">;
    /** Named compiled route polylines keyed by canonical path. */
    readonly ways?: ReadonlyMap<string, readonly IAutoMovieVector3[]>;
    /** Optional obstacle footprints or clear-area circles `(x, z, radius)` to exclude. */
    readonly obstacles?: readonly {
      readonly x: number;
      readonly z: number;
      readonly radius: number;
    }[];
  }

  /** What every population of a production is compiled against. */
  export interface IContext {
    /**
     * World whose routes the layouts name and whose surfaces carry the grounded
     * populations. Without it there are none.
     */
    world?: Partial<Pick<IAutoMovieWorldDesign, "routes" | "surfaces">>;

    /**
     * Compiled place ground, ways, sites and obstacles for populations bound via
     * `IAutoMoviePopulationDesign.place` (#8817).
     */
    readonly place?: IPlaceContext;

    /**
     * Cues that rearrange the populations. The record of a grounded population
     * then also keeps the surfaces under the layouts of its cues, from the source,
     * world or place, that carries it at rest. Without them it keeps those under
     * its resting places, and a member that a cue moves over another surface keeps
     * the height of the anchor.
     */
    readonly motions?: readonly Pick<IAutoMovieFormationMotion, "formation" | "layout">[];

    /**
     * Model groups by id. Each is hashed into the digest of its level and
     * measured for its radius, unless `modelDigests` or `projectionRadii` has it.
     */
    models?: ReadonlyMap<string, IAutoMovieModel>;

    /**
     * Digests of model groups by id, as `compiledPopulationRepresentation` gave them
     * for the same content. A caller that compiles one model in several inventories
     * then hashes it once.
     */
    readonly modelDigests?: ReadonlyMap<string, string>;

    /**
     * Stated radius about the root in metres, positive and finite, by the id of
     * the group: for a group whose geometry is not supplied, or whose motion
     * reaches farther than its rest pose.
     */
    projectionRadii?: ReadonlyMap<string, number>;
  }

  /**
   * Compile one population without expanding it. The design is first brought to
   * what can be placed, and each difference from it is a finding. Only a
   * population without any place is not compiled.
   */
  export interface IProps extends IContext {
    /** The population to compile. */
    population: IAutoMoviePopulationDesign;
  }

  /**
   * Compile every population of a list. The records are keyed by id in code-unit
   * order, whatever the order of the list.
   */
  export interface IInventoryProps extends IContext {
    /** The populations to compile. */
    populations: readonly IAutoMoviePopulationDesign[];
  }
}
