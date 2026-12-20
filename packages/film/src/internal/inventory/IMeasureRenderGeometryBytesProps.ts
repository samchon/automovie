import type {
  IAutoMovieMeasureRenderSimulation,
  IAutoMovieModel,
  IAutoMovieRenderModelCost,
} from "@automovie/interface";

  /** Inputs of the render inventory's geometry memory phase. */
export interface IMeasureRenderGeometryBytesProps {
  /**
   * Ground and simulated buffer bytes the earlier phases counted.
   */
  base: number;

  /**
   * The subject's models by id.
   */
  byId: ReadonlyMap<string, IAutoMovieModel>;

  /**
   * Ids of the models the population phase drew.
   */
  drawnModels: ReadonlySet<string>;

  /**
   * Ids of the drawn models it flattened into one buffer.
   */
  flattenedModels: ReadonlySet<string>;

  /**
   * Each drawn model's cost record; this phase adds the padding bytes.
   */
  costs: ReadonlyMap<string, IAutoMovieRenderModelCost>;

  /**
   * Appends one owner row.
   */
  add: IAutoMovieMeasureRenderSimulation.IProps["add"];
}
