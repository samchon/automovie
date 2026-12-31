import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieCompiledFormationHero } from "../formation/IAutoMovieCompiledFormationHero";
import type { IAutoMovieCompiledFormationLod } from "../formation/IAutoMovieCompiledFormationLod";
import type { IAutoMovieFormationBounds } from "../formation/IAutoMovieFormationBounds";
import type { IAutoMovieWorldRoute } from "../scene/IAutoMovieWorldRoute";
import type { IAutoMovieWorldSurface } from "../scene/IAutoMovieWorldSurface";
import type { IAutoMovieCompiledInstancePrototype } from "../subject/IAutoMovieCompiledInstancePrototype";
import type { IAutoMovieInstanceVariation } from "../subject/IAutoMovieInstanceVariation";
import type { IAutoMoviePopulationBlock } from "./IAutoMoviePopulationBlock";
import type { IAutoMoviePopulationChunk } from "./IAutoMoviePopulationChunk";
import type { IAutoMoviePopulationLayout } from "./IAutoMoviePopulationLayout";

/**
 * A population as it can be placed, with all that regenerates its members. It
 * carries the routes and the ground that can place them, so no reader needs the
 * world beside it.
 */
export interface IAutoMovieCompiledPopulation {
  /** Format of this record. */
  version: 2;

  /** Id of the design. */
  id: string;

  /** Number of members. */
  count: number;

  /**
   * Members that no node replaces for the whole shot. The slot of a hero with
   * `from` or `to` counts.
   */
  anonymousCount: number;

  /** Model group of the prototype `default`. */
  model: string;

  /** The groups that a member may show, `default` of weight one first. */
  prototypes: IAutoMovieCompiledInstancePrototype[];

  /** Where the members stand in the frame of the population. */
  layout: IAutoMoviePopulationLayout;

  /** Blocks in place of the one layout. */
  blocks?: IAutoMoviePopulationBlock[];

  /**
   * The routes of the world, or the ways of the place without any, for the
   * layouts of this population and for those of the cues that rearrange it.
   */
  routes: IAutoMovieWorldRoute[];

  /** Origin of the frame in the world, metres. */
  anchor: IAutoMovieVector3;

  /**
   * The surfaces that reach under a grounded population, in their declared order:
   * those of the world, or those of its place where none of the world does. They
   * reach under its resting places and under the layouts of the cues it was
   * compiled with. Empty for one that is not grounded or stands over none.
   */
  ground: IAutoMovieWorldSurface[];

  /** Heading of the frame in the world, degrees. */
  facingDeg: number;

  /** Share of the ground's normal that the up axis of a member takes. */
  lean?: number;

  /** Seed of all that differs between the members. */
  seed: number;

  /**
   * What differs from member to member. For a design without a variation it is
   * the one that leaves every member as its model is.
   */
  variation: IAutoMovieInstanceVariation;

  /** Box about the places of all members, without their models. */
  bounds: IAutoMovieFormationBounds;

  /** Mean of those places. */
  centroid: IAutoMovieVector3;

  /**
   * How far the largest prototype reaches from its root before a member is
   * scaled, metres: as stated by the caller or as measured at rest.
   */
  projectionRadius: number;

  /** Ranges of slots that a reader regenerates and culls on their own. */
  chunks: IAutoMoviePopulationChunk[];

  /**
   * The members that a node of the scene shows, by slot: for the whole shot, or on
   * `[from, to)` where a hero states either.
   */
  heroes: IAutoMovieCompiledFormationHero[];

  /** Levels of detail of the prototype `default`. */
  lod: IAutoMovieCompiledFormationLod[];

  /** Digest of every other field. */
  digest: string;
}
