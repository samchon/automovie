import type { IEstimatesPin } from "./IEstimatesPin";

/** The `ESTIMATES`. */
export interface IEstimates {
  post: number;
  beam: number;
  box: number;
  pin: Readonly<IEstimatesPin>;
  winch: number;
}
