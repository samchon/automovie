import type { IAutoMovieMesh } from "../model/IAutoMovieMesh";
import type { IAutoMoviePlantingDetail } from "./IAutoMoviePlantingDetail";
import type { IAutoMoviePlantingMeshPlan } from "./IAutoMoviePlantingMeshPlan";
import type { IAutoMoviePlantingState } from "./IAutoMoviePlantingState";

/** Builds a grown plant's wood and organs at one level of detail. */
export namespace IAutoMovieMeshPlanting {
  /** The plant and the level. */
  export interface IProps {
    /** The grown plant, only read. Every level reads the same one. */
    plant: IAutoMoviePlantingState;

    /** The level of detail. */
    detail: IAutoMoviePlantingDetail;
  }

  /** The plan and the meshes it counted. */
  export interface IResult {
    /** What was drawn. */
    plan: IAutoMoviePlantingMeshPlan;

    /**
     * The mesh of each part of the plan, in its order. Texture `u` of the wood
     * runs a whole number of times around a limb and `v` along it, both close to
     * metres. An organ's mesh holds every kept one after another.
     */
    meshes: IAutoMovieMesh[];
  }
}
