import type { IAutoMovieContactReceipt } from "@automovie/interface";

export interface IPhysicalContactRelease {
  matches: (receipt: IAutoMovieContactReceipt) => boolean;
  qualifies: (
    receipt: IAutoMovieContactReceipt,
    sample: IAutoMovieContactReceipt.ISample | undefined,
  ) => boolean;
}
