import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

export interface IDeliveryDecode {
  /**
   * Native video presentation and observations.
   */
  video: IAutoMovieDeliveryContentAudit.IStream;
  /**
   * Audio availability before the host's separate decode.
   */
  audio: IAutoMovieDeliveryContentAudit.IStream;
  /**
   * The listed primary audio stream for the second decoder pass.
   */
  audioIndex?: number;
}
