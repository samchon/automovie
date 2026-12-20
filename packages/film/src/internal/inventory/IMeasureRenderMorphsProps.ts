import type {
  AutoMovieRenderMetric,
  IAutoMovieModel,
  IAutoMovieRenderOwnerCost,
} from "@automovie/interface";

  /** Inputs for measuring runtime CSR sparse morph GPU texture allocations. */
export interface IMeasureRenderMorphsProps {
  /** All declared models indexed by id. */
  readonly byId: ReadonlyMap<string, IAutoMovieModel>;

  /** Drawn model ids to measure. */
  readonly drawnModels: ReadonlySet<string>;

  /** Append one owner cost row to the render inventory. */
  readonly add: (
    owner: string,
    source: string,
    metric: AutoMovieRenderMetric,
    cost: number,
    kind?: IAutoMovieRenderOwnerCost["kind"],
  ) => void;
}
