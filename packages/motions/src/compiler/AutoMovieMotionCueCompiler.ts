import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanCue,
  IAutoMovieResult,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { placeBeatCues } from "../internal/motion-compiler/film/cues/placeBeatCues";
import { placeDialogueCues } from "../internal/motion-compiler/film/cues/placeDialogueCues";
import { placeInstantCues } from "../internal/motion-compiler/film/cues/placeInstantCues";
import { placeOrderCues } from "../internal/motion-compiler/film/cues/placeOrderCues";
import { placeSectionWaveCues } from "../internal/motion-compiler/film/cues/placeSectionWaveCues";

/** Place the named instants of cue tracks from what each track follows. */
export namespace AutoMovieMotionCueCompiler {
  /**
   * Place one `section` cue per authored section.
   *
   * @param wave The sections' film seconds, or their distances, origin second
   *   and speed.
   * @returns The track, or the refused section with the sections placed before
   *   it.
   */
  export function sectionWave(
    wave: IAutoMovieMotionHumanCue.ISectionWave,
  ): IAutoMovieResult<IAutoMovieScheduleCue[], IAutoMovieMotionError, IAutoMovieScheduleCue[] | null> {
    return placeSectionWaveCues(wave);
  }

  /**
   * Place each order's preparatory word and word of execution in film order.
   *
   * @param orders The commands, in the order given.
   * @returns The track, or the refused caution with the commands before it.
   */
  export function orders(
    orders: readonly IAutoMovieMotionHumanCue.IOrder[],
  ): IAutoMovieResult<IAutoMovieScheduleCue[], IAutoMovieMotionError, IAutoMovieScheduleCue[] | null> {
    return placeOrderCues(orders);
  }

  /**
   * Place the instants a source publishes.
   *
   * @param source What publishes the instants.
   * @param names The labels to keep; every label when absent.
   * @returns The track, in time order.
   */
  export function instants(
    source: IAutoMovieMotionHumanCue.IInstants,
    names?: readonly string[],
  ): IAutoMovieScheduleCue[] {
    return placeInstantCues(source, names);
  }

  /**
   * Place a `beat` at every beat and a `downbeat` at the first beat of each bar.
   *
   * @param beats The tempo, the first beat, the count and the meter.
   * @returns The track, or the refusal of a nonpositive tempo, count or meter,
   *   or of a track too large to store.
   */
  export function beats(
    beats: IAutoMovieMotionHumanCue.IBeats,
  ): IAutoMovieResult<IAutoMovieScheduleCue[], IAutoMovieMotionError, null> {
    return placeBeatCues(beats);
  }

  /**
   * Place each line's start, accents, phrase ends and end in film order.
   *
   * @param lines The lines, in the order spoken.
   * @returns The track, or the refused line with the complete lines before it.
   */
  export function dialogue(
    lines: readonly IAutoMovieMotionHumanCue.ILine[],
  ): IAutoMovieResult<IAutoMovieScheduleCue[], IAutoMovieMotionError, IAutoMovieScheduleCue[] | null> {
    return placeDialogueCues(lines);
  }
}
