import { IAutoMovieAnalysisMetricGap } from "@automovie/interface";

export interface IAnalyzeAcousticsMetricEntry {
  key: string;
  unit: string;
  value: number | null;
  gap?: IAutoMovieAnalysisMetricGap;
  status?: "unsupported" | "not-run";
}
