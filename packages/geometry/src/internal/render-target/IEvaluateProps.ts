import {
  AutoMovieRenderMetric,
  IAutoMovieRenderBudget,
  IAutoMovieRenderInventory,
} from "@automovie/interface";

export interface IEvaluateProps {
  metric: AutoMovieRenderMetric;
  inventory: IAutoMovieRenderInventory;
  budget: IAutoMovieRenderBudget | null;
  gap: IAutoMovieRenderInventory["gaps"][number] | undefined;
  limit: number;
}
