import type {
  IAutoMovieBuiltBoundary,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

export interface ICitedBoundariesProps {
  cited: readonly string[];
  zoneSpace: string;
  boundaries: ReadonlyMap<string, IAutoMovieBuiltBoundary>;
  path: string;
  label: string;
  out: IAutoMovieViolationCollector;
}
