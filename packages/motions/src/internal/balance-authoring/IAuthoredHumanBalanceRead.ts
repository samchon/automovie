import type { IHumanBalanceReadingPlaced } from "../balance-reading/IHumanBalanceReadingPlaced";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One reading of a posture: the placed centre and soles, and their hull.
 */
export interface IAuthoredHumanBalanceRead {
  placed: IHumanBalanceReadingPlaced;
  hull: IAutoMovieVector3[];
}
