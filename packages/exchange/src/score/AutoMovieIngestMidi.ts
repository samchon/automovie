import type { IAutoMovieDecodedScore } from "@automovie/interface";

import { decodeMidiScore } from "../internal/midi/decodeMidiScore";

/** Decodes Standard MIDI Files into scores. */
export namespace AutoMovieIngestMidi {
  /**
   * Read a Standard MIDI File of format 0 or 1 into its tempo map, meters and
   * notes on the file's tick grid, with each note's score seconds.
   *
   * Tempo and time-signature events of every track form one map; a later
   * tempo at the same tick replaces an earlier one. Each note-on is paired
   * with the next note-off of its pitch and channel in its track, a note-on of
   * velocity 0 counting as a note-off. A note-on that is never released and a
   * file that sets no tempo at tick 0 are reported in `unsupported`. The
   * parsing and pairing are ported from music21; the reader refuses where
   * music21 guesses.
   *
   * @param bytes The complete file, borrowed for the read.
   * @returns The score; nothing in it refers to `bytes`.
   * @throws {Error} On a missing or malformed chunk, a format other than 0 or
   *   1, an SMPTE division, a truncated event, running status with no earlier
   *   status, or a tempo of zero.
   */
  export function read(bytes: Uint8Array): IAutoMovieDecodedScore {
    return decodeMidiScore(bytes);
  }
}
