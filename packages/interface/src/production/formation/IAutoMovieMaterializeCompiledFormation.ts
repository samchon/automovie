import type { IAutoMovieModel } from "../../model/IAutoMovieModel";
import type { IAutoMovieWorldSurface } from "../scene/IAutoMovieWorldSurface";
import type { IAutoMovieFormationDesign } from "./IAutoMovieFormationDesign";

/**
 * Data and callback contracts shared by the MaterializeCompiledFormation
 * operations.
 */
export namespace IAutoMovieMaterializeCompiledFormation {
  /**
   * Compile one formation design into its compact, regenerable runtime record.
   *
   * The record stores what regenerates the members rather than the members: the
   * layout, anchor, heading and seed, one bounds and centroid per chunk of
   * {@link AutoMovieGeometryFormationChunkSize} slots with that chunk's anonymous
   * count once heroes are excluded, each hero's promoted base transform, the
   * anonymous representation tiers the design declares, the measured or stated
   * member radius, a domain-separated motion phase seed, and a digest of every
   * other field.
   *
   * The terrain it snapshots is the part of the world that can be under a
   * member: the surfaces whose ground-plan extent reaches the footprint
   * measured on level ground, in declared order. Relief moves members up and
   * down, never sideways, so that footprint holds on any terrain, and a unit
   * with nothing under it reuses the level pass as its finished summary.
   *
   * A member's radius is measured on the supplied model group in its rest pose,
   * unless the table states one. A tier whose group has neither takes the base
   * group's; a formation whose base has neither is refused, because its size is
   * unknown. The digest is SHA-256 over canonical JSON v2 computed
   * without a Node built-in.
   */
  export interface IProps {
    /** Formation design to compile. */
    formation: IAutoMovieFormationDesign;
    /**
     * Model groups keyed by the id the formation and its tiers name, hashed
     * into each tier's digest and measured for its radius; empty when none are
     * supplied.
     */
    models?: ReadonlyMap<string, IAutoMovieModel>;
    /**
     * Stated root-centered radius in metres keyed by model group id, positive
     * and finite: for a group whose geometry is not supplied, or whose motion
     * reaches farther than its rest pose.
     */
    projectionRadii?: ReadonlyMap<string, number>;
    /** World terrain in declared order; empty when the world has none. */
    surfaces?: readonly IAutoMovieWorldSurface[];
  }
}
