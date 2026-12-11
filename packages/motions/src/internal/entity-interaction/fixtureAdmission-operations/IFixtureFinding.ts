import type { IAutoMovieErrorRange } from "@automovie/interface";

/** Input facts produced during a fixture's deterministic admission. */
export interface IFixtureFinding {
  axis: string;
  value: unknown;
  feasible: IAutoMovieErrorRange | null;
  reason: string;
  fix: string;
}
