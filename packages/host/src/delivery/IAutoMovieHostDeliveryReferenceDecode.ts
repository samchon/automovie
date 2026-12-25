import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

/** Reference evidence for the picture and sound tracks passed to the encoder. */
export interface IAutoMovieHostDeliveryReferenceDecode {
  /** Evidence for the encoder's picture input. */
  video: IAutoMovieDeliveryContentAudit.IStream;

  /** Evidence for each sound track of the encoder, in the plan's order. */
  audio: IAutoMovieDeliveryContentAudit.IStream[];
}
