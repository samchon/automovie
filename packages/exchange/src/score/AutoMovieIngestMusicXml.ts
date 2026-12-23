import type { IAutoMovieDecodedScore } from "@automovie/interface";

import { decodeMusicXmlScore } from "../internal/musicxml/decodeMusicXmlScore";
import { restateScore } from "../internal/score/restateScore";
import type { IAutoMovieScore } from "./IAutoMovieScore";

/** Decodes MusicXML scores. */
export namespace AutoMovieIngestMusicXml {
  /**
   * Read an uncompressed MusicXML document, partwise or timewise, for any
   * instruments and voices.
   *
   * Each part is a track. A note tied to the last one of its height sounds with
   * it as one note. Grace, cue and unpitched notes, quarter tones and every
   * written mark are kept. The notes stand once and `played` lists the bars with
   * their repeats and jumps taken. The timing is ported from music21's MusicXML
   * importer; the reader refuses where music21 guesses.
   *
   * @param text The document's text; a compressed `.mxl` archive is not read.
   * @throws {Error} On malformed XML, `divisions` that are not a positive whole
   *   number, a duration off the tick grid or before any `divisions`, a tempo
   *   that is not positive, or a grouping that a meter does not permit.
   */
  export function decode(
    text: string,
    options: IAutoMovieScore.IOptions = {},
  ): IAutoMovieScore {
    return decodeMusicXmlScore(text, options);
  }

  /**
   * Read the sounded MIDI keys of a MusicXML document. Repeats, grace, cue and
   * unpitched notes, quarter tones and ornaments are left out and reported in
   * `unsupported`; {@link decode} keeps them.
   *
   * @param text The document's text; a compressed `.mxl` archive is not read.
   * @throws {Error} As {@link decode} does, and on a pitch outside the MIDI
   *   keys.
   */
  export function read(
    text: string,
    options: IAutoMovieScore.IOptions = {},
  ): IAutoMovieDecodedScore {
    return restateScore(decodeMusicXmlScore(text, options));
  }
}
