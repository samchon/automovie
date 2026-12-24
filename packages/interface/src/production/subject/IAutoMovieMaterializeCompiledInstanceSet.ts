import type { IAutoMovieModel } from "../../model/IAutoMovieModel";
import type { IAutoMovieWorldDesign } from "../scene/IAutoMovieWorldDesign";
import type { IAutoMovieInstanceSetDesign } from "./IAutoMovieInstanceSetDesign";

/**
 * Data and callback contracts shared by the MaterializeCompiledInstanceSet
 * operations.
 */
export namespace IAutoMovieMaterializeCompiledInstanceSet {
  /**
   * Compile one world instance set into its compact runtime without expanding
   * it.
   *
   * The record keeps the placement and variation laws, the route snapshot a
   * route layout follows, one bounds and centroid per chunk of
   * {@link AutoMovieGeometryInstanceChunkSize} slots, the representation tiers and
   * measured or stated radius of the base model group and every declared
   * prototype, and a digest of every other field. A declared prototype table is
   * compiled with the base group's default first, which is the choice list
   * every member is regenerated against afterwards.
   *
   * Bounds are measured by regenerating each slot through {@link prepareInstanceSlot},
   * after the design is brought to what can be placed: as many members as have a
   * place, one on a route without length, and prototypes that the set declares.
   * So every consumer can regenerate the record. Each difference from the design
   * is a finding, and only a set without any place is not compiled. Member radii
   * are measured on the supplied model groups unless the table states them; a
   * tier with neither takes its prototype's, and a prototype with neither counts
   * as a point and is told.
   * The digest is SHA-256 over
   * canonical JSON v2 computed without a Node built-in.
   */
  export interface IProps {
    /** Instance set design to compile. */
    instanceSet: IAutoMovieInstanceSetDesign;
    /** World routes a route layout resolves its route from. */
    world: Pick<IAutoMovieWorldDesign, "routes">;
    /**
     * Model groups keyed by the id the set, its prototypes and their tiers
     * name, hashed into each tier's digest and measured for its radius; empty
     * when none are supplied.
     */
    models?: ReadonlyMap<string, IAutoMovieModel>;
    /**
     * Stated root-centered radius in metres keyed by model group id, positive
     * and finite: for a group whose geometry is not supplied, or whose motion
     * reaches farther than its rest pose.
     */
    projectionRadii?: ReadonlyMap<string, number>;
  }
}
