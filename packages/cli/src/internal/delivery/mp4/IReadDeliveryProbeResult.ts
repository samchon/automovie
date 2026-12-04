import type {
  IAutoMovieProductionAudioProbe,
  IAutoMovieProductionVideoProbe,
} from "@automovie/interface";

/** The encoded picture facts and any primary audio track facts. */
export interface IReadDeliveryProbeResult {
  video: IAutoMovieProductionVideoProbe;
  audio: IAutoMovieProductionAudioProbe | null;
}
