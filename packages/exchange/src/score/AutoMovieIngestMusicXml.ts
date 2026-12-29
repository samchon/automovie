import type { IAutoMovieScore } from "@automovie/interface";

import { decodeMusicXmlScore } from "../internal/musicxml/decodeMusicXmlScore";
import type { IGraceTimingContext as IScoreGraceTimingContext } from "../internal/score/IGraceTimingContext";
import type { IGraceTimingDecision as IScoreGraceTimingDecision } from "../internal/score/IGraceTimingDecision";
import type { IGraceTimingPolicy as IScoreGraceTimingPolicy } from "../internal/score/IGraceTimingPolicy";
import type { IKeyedScoreReading } from "../internal/score/IKeyedScoreReading";
import type { IScoreReading } from "../internal/score/IScoreReading";
import { restateScore } from "../internal/score/restateScore";

/** Decodes MusicXML scores. */
export namespace AutoMovieIngestMusicXml {
  /** A score as its file states it, with `findings` of what breaks the format. */
  export type IScore = IScoreReading;

  /** The keys of a score, with `findings` of what breaks the format. */
  export type IKeyedScore = IKeyedScoreReading;

  /** Literal score facts passed to a caller-supplied grace-note timing policy. */
  export type IGraceTimingContext = IScoreGraceTimingContext;

  /** Caller-supplied placement and tick duration for an unstated grace step. */
  export type IGraceTimingDecision = IScoreGraceTimingDecision;

  /** Caller-supplied timing policy for grace notes omitting format timing attributes. */
  export type IGraceTimingPolicy = IScoreGraceTimingPolicy;

  /** Options for keyed projection, separating caller-owned performance timing from decoding. */
  export interface IReadOptions extends IAutoMovieScore.IOptions {
    /**
     * Optional caller-supplied policy for grace notes whose MusicXML element states
     * none of `steal-time-previous`, `steal-time-following`, or `make-time`.
     *
     * Omit to leave unstated grace notes out with an ordered `unsupported`
     * (`kind: "graceNote"`) diagnostic instead of guessing performance timing.
     */
    readonly graceTiming?: IGraceTimingPolicy;
  }

  /**
   * Read an uncompressed MusicXML document, partwise or timewise, for any
   * instruments and voices.
   *
   * Each part is a track. A note tied to the last one of its height sounds with
   * it as one note. Grace, cue and unpitched notes, quarter tones and every
   * written mark are kept. The notes stand once and `played` lists the bars with
   * their repeats and jumps taken. The timing is ported from music21's MusicXML
   * importer.
   *
   * What breaks the format is told in `findings` and the rest is read. A duration goes
   * to the nearest tick, and one before any `divisions` counts quarter notes. A note
   * without a height or kind is left out and keeps its time. A tempo that is not
   * positive is ignored. A meter whose counts are no multiple of three beats simply
   * although `compound` was chosen for it.
   *
   * @param text The document's text; a compressed `.mxl` archive is not read.
   * @throws {Error} On malformed XML or a root that is no score.
   */
  export function decode(
    text: string,
    options: IAutoMovieScore.IOptions = {},
  ): IScore {
    return decodeMusicXmlScore(text, options);
  }

  /**
   * Read the keyed MIDI notes of a MusicXML document. Explicit grace timings
   * (`steal-time-previous`, `steal-time-following`, `make-time`) and format-declared
   * ornaments are applied literally; unstated grace notes require a caller-supplied
   * `options.graceTiming` policy and are otherwise left out with an ordered
   * `unsupported` (`kind: "graceNote"`) entry. A quarter note then has at least 960
   * ticks. Repeats, cue and unpitched notes and quarter tones are left out and
   * reported in `unsupported`; {@link decode} keeps them. A pitch outside the MIDI
   * keys is left out and told in `findings`.
   *
   * @param text The document's text; a compressed `.mxl` archive is not read.
   * @throws {Error} As {@link decode} does.
   */
  export function read(
    text: string,
    options: IReadOptions = {},
  ): IKeyedScore {
    return restateScore(decodeMusicXmlScore(text, options), {
      ...(options.graceTiming === undefined
        ? {}
        : { graceTiming: options.graceTiming }),
    });
  }
}
