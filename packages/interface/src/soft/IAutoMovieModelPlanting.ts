import type { IAutoMovieMaterial } from "../material/IAutoMovieMaterial";
import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMovieMeshPlanting } from "./IAutoMovieMeshPlanting";
import type { IAutoMoviePlantingMeshPlan } from "./IAutoMoviePlantingMeshPlan";

/** Makes a model of a grown plant at one level of detail. */
export namespace IAutoMovieModelPlanting {
  /** The plant, the level and what it is made of. */
  export interface IProps extends IAutoMovieMeshPlanting.IProps {
    /** Id of the model. */
    id: string;

    /**
     * Material of each part, by `wood` or the id of an organ. A part without one
     * is drawn with the renderer's neutral material, which tells that it is
     * missing.
     */
    materials?: Readonly<Record<string, IAutoMovieMaterial>>;
  }

  /** The model and what was counted for it. */
  export interface IResult {
    /** What was drawn. */
    plan: IAutoMoviePlantingMeshPlan;

    /**
     * One part for each part of the plan that holds a triangle. An instance set
     * with the placements of an arrangement as its explicit layout draws a bed of
     * it, with the models of coarser levels as its levels of detail.
     */
    model: IAutoMovieModel;
  }
}
