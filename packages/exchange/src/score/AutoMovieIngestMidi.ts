import type { IAutoMovieScore } from "@automovie/interface";

import { decodeMidiScores } from "../internal/midi/decodeMidiScores";
import type { IKeyedScoreReading } from "../internal/score/IKeyedScoreReading";
import type { IScoreReading } from "../internal/score/IScoreReading";
import { restateScore } from "../internal/score/restateScore";

/** Decodes Standard MIDI Files into scores. */
export namespace AutoMovieIngestMidi {
  /** A piece as its file states it, with `findings` of what breaks the format. */
  export type IScore = IScoreReading;

  /** The keys of a piece, with `findings` of what breaks the format. */
  export type IKeyedScore = IKeyedScoreReading;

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
   * `unsupported`. The parsing and pairing are ported from music21.
   *
   * What breaks the format is told in `findings` and the rest is read. A track ends at
   * its first event that cannot be read, a tempo of zero is ignored, a format or time
   * code that does not exist is taken by its number, and a meter whose counts are no
   * multiple of three beats simply although `compound` was chosen for it.
   *
   * @param bytes The complete file, borrowed for the read.
   * @returns The pieces in file order; nothing in them refers to `bytes`. Findings about
   *   the file as a whole stand in the first.
   * @throws {Error} On a file that does not start with an `MThd` chunk of six bytes or
   *   more, or a division without ticks.
   */
  export function decode(
    bytes: Uint8Array,
    options: IAutoMovieScore.IOptions = {},
  ): IScore[] {
    return decodeMidiScores(bytes, options);
  }

  /**
   * Read the first piece of a Standard MIDI File on ticks that divide a quarter note.
   * It gives the same notes, tempos and beats as {@link decode}.
   *
   * Ticks that divide a second are restated without rounding on quarter notes of one
   * second each. That and further pieces, which {@link decode} gives, are told in
   * `findings`.
   *
   * @param bytes The complete file, borrowed for the read.
   * @returns The score; nothing in it refers to `bytes`.
   * @throws {Error} As {@link decode} does.
   */
  export function read(
    bytes: Uint8Array,
    options: IAutoMovieScore.IOptions = {},
  ): IKeyedScore {
    const scores: IScore[] = decodeMidiScores(bytes, options);
    const first: IScore = scores[0]!;
    return restateScore(
      scores.length === 1
        ? first
        : {
            ...first,
            findings: [
              ...(first.findings ?? []),
              {
                path: "MThd",
                reason: `The file of format 2 holds ${scores.length} pieces. The first one was read.`,
              },
            ],
          },
    );
  }
}
