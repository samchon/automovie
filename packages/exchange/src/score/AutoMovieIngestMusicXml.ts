import type { IAutoMovieDecodedScore } from "@automovie/interface";

import { decodeMusicXmlScore } from "../internal/musicxml/decodeMusicXmlScore";

/** Decodes MusicXML scores. */
export namespace AutoMovieIngestMusicXml {
  /**
   * Read an uncompressed partwise MusicXML document into its tempo map,
   * meters and notes on one tick grid, with each note's score seconds.
   *
   * Each `part` is a track, in document order. Notes keep their `voice`,
   * `staff` and written `fingering`; a note tied to the last one of its pitch
   * sounds with it as one note. Repeats and endings are not expanded; grace,
   * cue and unpitched notes are left out; a note with no fingering, an
   * ornament and a missing tempo at the start are reported in `unsupported`.
   * The timing is ported from music21's MusicXML importer; the reader refuses
   * where music21 guesses.
   *
   * @param text The document's text; a compressed `.mxl` archive is not read.
   * @returns The score.
   * @throws {Error} On malformed XML, a timewise score, `divisions` that are
   *   not a positive whole number, a duration off the tick grid or before any
   *   `divisions`, a pitch outside the MIDI keys, or a tempo that is not
   *   positive.
   */
  export function read(text: string): IAutoMovieDecodedScore {
    return decodeMusicXmlScore(text);
  }
}
