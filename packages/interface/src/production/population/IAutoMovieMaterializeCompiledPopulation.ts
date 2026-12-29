import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModel } from "../../model/IAutoMovieModel";
import type { IAutoMovieWorldDesign } from "../scene/IAutoMovieWorldDesign";
import type { IAutoMoviePopulationDesign } from "./IAutoMoviePopulationDesign";

/** Inputs of the compilation of populations. */
export namespace IAutoMovieMaterializeCompiledPopulation {
  /** Compiled place ground, ways, sites and clear obstacles bound to a population (#8817). */
  export interface IPlaceContext {
    /** Sample compiled ground height and optional upward normal at world `(x, z)`. */
    readonly groundAt?: (
      x: number,
      z: number,
    ) => { readonly y: number; readonly normal?: IAutoMovieVector3 } | null;
    /** Named compiled site or seat transforms keyed by canonical path. */
    readonly sites?: ReadonlyMap<string, IAutoMovieRigidTransform>;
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
     * Model groups by id. Each is hashed into the digest of its level and
     * measured for its radius.
     */
    models?: ReadonlyMap<string, IAutoMovieModel>;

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
