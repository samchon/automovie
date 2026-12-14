import type { IAutoMovieContactReceipt } from "@automovie/interface";

/** Recent floor receipts for one body in contact-ledger order. */
export type TrackPhysicalWorldSupportReceipts = (
  body: string,
  t: number,
) => readonly IAutoMovieContactReceipt[];
