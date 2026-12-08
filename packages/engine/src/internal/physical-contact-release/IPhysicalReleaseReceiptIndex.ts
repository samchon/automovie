import type { IAutoMovieContactReceipt } from "@automovie/interface";

import type { PreparePhysicalReleaseSampler } from "./PreparePhysicalReleaseSampler";

export interface IPhysicalReleaseReceiptIndex {
  note: (receipt: IAutoMovieContactReceipt) => void;
  prepare: PreparePhysicalReleaseSampler;
}
