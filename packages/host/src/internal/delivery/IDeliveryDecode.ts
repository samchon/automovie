import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

export interface IDeliveryDecode {
  /**
   * Native video presentation and observations.
   */
  video: IAutoMovieDeliveryContentAudit.IStream;
  /**
   * Each listed audio stream before the host's separate decode; empty when the
   * file has none.
   */
  audio: IAutoMovieDeliveryContentAudit.IStream[];
  /**
   * The indices of the listed audio streams, each for a decoder pass of its own.
   */
  audioIndices: number[];
}
