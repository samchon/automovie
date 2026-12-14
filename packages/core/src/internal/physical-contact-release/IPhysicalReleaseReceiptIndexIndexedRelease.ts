import type { IAutoMovieContactReceipt } from "@automovie/interface";

import type { preparePhysicalContactRelease } from "./preparePhysicalContactRelease";

export interface IPhysicalReleaseReceiptIndexIndexedRelease {
  policy: NonNullable<ReturnType<typeof preparePhysicalContactRelease>>;
  completed: number;
  pendingTime: number;
  pending: Set<IAutoMovieContactReceipt>;
}
