import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import type { IDeliveryDecode } from "./IDeliveryDecode";

/** Read only timing and detector evidence from one native decoder. */
export interface IDeliveryVideoLog {
  /** Consume one complete UTF-8 line in arrival order. */
  push(line: string): void;

  /** The lines that list the streams of the input, up to the stream mapping. */
  listing(): string;

  /** Reconcile the retained frame records with the actual output clock. */
  finish(
    expected: Pick<IAutoMovieDeliveryContentAudit.IPropsExpected, "frameRate" | "frameCount" | "sounds">,
  ): Promise<IDeliveryDecode>;
}
