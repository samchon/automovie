import type {
  IAutoMovieProductionAudioProbe,
  IAutoMovieProductionVideoProbe,
} from "@automovie/interface";

/** Result read from one MP4's track and timing headers. */
export interface IAutoMovieHostDeliveryProbe {
  /** Every track in file order, whatever its kind or codec. */
  tracks: IAutoMovieHostDeliveryProbe.ITrack[];

  /** The first H.264 track's facts, or null when the file has none. */
  video: IAutoMovieProductionVideoProbe | null;

  /** Every audio track's facts in file order, empty when the file has none. */
  audio: IAutoMovieProductionAudioProbe[];
}

/** The track list of a delivery probe. */
export namespace IAutoMovieHostDeliveryProbe {
  /** One track as its headers describe it. */
  export interface ITrack {
    /** The track's number in its file. */
    id: number;

    /** The media handler, such as `vide` for pictures or `soun` for sound. */
    handler: string;

    /** The ISO 639-2 language code, or `und` when the file names none. */
    language: string;

    /** The sample entry type, such as `avc1`, `hvc1`, `av01` or `mp4a`. */
    codec: string;

    /** How long the edit list presents the track, its pauses included. */
    presentedSeconds: number;
  }
}
