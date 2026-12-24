import type { IAutoMoviePlantingCluster } from "../../soft/IAutoMoviePlantingCluster";
import type { IAutoMoviePlantingDomain } from "../../soft/IAutoMoviePlantingDomain";
import type { IAutoMovieRenderPrototypeCost } from "./IAutoMovieRenderPrototypeCost";

/**
 * One planting cluster drawn as an instanced wood and an instanced leaf batch.
 *
 * @todo Waits for the engine's new formations, garments and effects. Then a
 *   list of drawables with their owner and cost replaces the kinds here.
 */
export interface IAutoMovieRenderPlanting {
  /** The recipe every member of the cluster instances. */
  domain: IAutoMoviePlantingDomain;

  /** The cluster placing the members. */
  cluster: IAutoMoviePlantingCluster;

  /** Semantic id of the owning building space, or `null` when unowned. */
  owner: string | null;

  /** Material id of the wood batch, or `null` for the default. */
  branchMaterial: string | null;

  /** Material id of the leaf batch, or `null` for the default. */
  leafMaterial: string | null;

  /**
   * Counts of the mesh of one plant's whole wood, or `null` when the caller did
   * not state them.
   *
   * {@link IAutoMoviePlantingMeshPlan.wood} of the drawn level is this record.
   * The level is not in the recipe, so an absent cost makes the geometry metrics
   * `not-run` while the batching metrics stay exact.
   */
  wood: IAutoMovieRenderPrototypeCost | null;

  /**
   * Counts of the mesh of one plant's leaves, or `null` when the caller did not
   * state them. A recipe bearing no leaves draws no leaf batch, so its absence
   * costs nothing and reports no gap.
   */
  leaves: IAutoMovieRenderPrototypeCost | null;
}
