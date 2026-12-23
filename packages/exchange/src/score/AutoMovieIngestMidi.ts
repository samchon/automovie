import type { IAutoMovieDecodedScore } from "@automovie/interface";

import { decodeMidiScores } from "../internal/midi/decodeMidiScores";
import { restateScore } from "../internal/score/restateScore";
import type { IAutoMovieScore } from "./IAutoMovieScore";

/** Decodes Standard MIDI Files into scores. */
export namespace AutoMovieIngestMidi {
  /**
   * Read every piece of a Standard MIDI File: one of format 0 or 1, and one
   * per track of format 2, each with its own tempo and meter.
   *
   * The ticks divide a quarter note, or a second when the file counts by a
   * time code. Tempo and time-signature events of a piece form one map; a
   * later tempo at the same tick replaces an earlier one. Each note-on is
   * paired with the next note-off of its pitch and channel in its track, a
   * note-on of velocity 0 counting as a note-off. A note-on that is never
   * released and a piece whose tempo is missing at tick 0 are reported in
   * `unsupported`. The parsing and pairing are ported from music21; the reader
   * refuses where music21 guesses.
   *
   * @param bytes The complete file, borrowed for the read.
   * @returns The pieces in file order; nothing in them refers to `bytes`.
   * @throws {Error} On a missing or malformed chunk, an unknown format or
   *   division, a truncated event, running status with no earlier status, a
   *   tempo of zero, or a grouping that a meter does not permit.
   */
  export function decode(
    bytes: Uint8Array,
    options: IAutoMovieScore.IOptions = {},
  ): IAutoMovieScore[] {
    return decodeMidiScores(bytes, options);
  }

  /**
   * Read a Standard MIDI File of one piece whose ticks divide a quarter note.
   * It gives the same notes, tempos and beats as {@link decode}.
   *
   * @param bytes The complete file, borrowed for the read.
   * @returns The score; nothing in it refers to `bytes`.
   * @throws {Error} As {@link decode} does, and on several pieces or a time
   *   code.
   */
  export function read(
    bytes: Uint8Array,
    options: IAutoMovieScore.IOptions = {},
  ): IAutoMovieDecodedScore {
    const scores: IAutoMovieScore[] = decodeMidiScores(bytes, options);
    if (scores.length !== 1)
      throw new Error(
        `The MIDI file of format 2 holds ${scores.length} pieces; read them with decode.`,
      );
    return restateScore(scores[0]!);
  }
}
