import type { IAutoMovieContactReceipt } from "@automovie/interface";

export interface IPhysicalSupportReceiptIndexSupportReceipt {
  receipt: IAutoMovieContactReceipt;
  ordinal: number;
  queue: Set<IPhysicalSupportReceiptIndexSupportReceipt>;
}
