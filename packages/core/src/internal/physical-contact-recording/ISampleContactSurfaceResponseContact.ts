import type { IAutoMovieContactReceipt } from "@automovie/interface";

export interface ISampleContactSurfaceResponseContact {
  receipt: IAutoMovieContactReceipt;
  events: (t: number) => IAutoMovieContactReceipt[];
  geometric: number | undefined;
}
