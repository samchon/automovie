import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IFootProfile {
  lead: "foot";
  highestGap: number;
  startHips: IAutoMovieVector3;
  rootFromHips: IAutoMovieVector3;
  admitStop(root: IAutoMovieVector3, time: number): void;
}
