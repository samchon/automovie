import { IAutoMovieAnalysisMetricGap } from "@automovie/interface";

export interface IMetricProps {
  key: string;
  unit: string;
  value: number | null;
  gap?: IAutoMovieAnalysisMetricGap;
  status?: "unsupported" | "not-run";
}
