/**
 * One sound track that an encode muxes beside the picture. The place of a track
 * in its list is its place among the sound streams of the file.
 */
export interface IAutoMovieVideoSoundTrack {
  /** The complete sound to encode, as a file FFmpeg reads. */
  source: string;

  /**
   * What the track is for, such as `commentary`. The file states it as the
   * track's title, so an audit can tell two tracks apart. Omit it for a track
   * that needs no name.
   */
  role?: string;

  /** The language of the track, an ISO 639-2 code of three letters. */
  language?: string;
}
