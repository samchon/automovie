import type { IAutoMovieContactReceipt } from "@automovie/interface";

export interface IPhysicalSupportReceiptIndex {
  note: (receipt: IAutoMovieContactReceipt, ordinal: number) => void;
  read: (body: string, time: number) => readonly IAutoMovieContactReceipt[];
}
