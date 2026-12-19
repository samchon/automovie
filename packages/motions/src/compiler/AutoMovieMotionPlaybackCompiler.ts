import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { Sample } from "../internal/evaluator/Sample";
import { evaluatorPrepareRead } from "../internal/evaluator/evaluatorPrepareRead";
import { evaluatorPrepareSample } from "../internal/evaluator/evaluatorPrepareSample";
import { bakeMotionTracks } from "../internal/motion-compiler/playback/bakeMotionTracks";
import { hydrateMotionTracks } from "../internal/motion-compiler/playback/hydrateMotionTracks";
import type { IHumanVerdictInspectionPacket } from "../internal/verdict-inspection/IHumanVerdictInspectionPacket";

/** Prepare the readers that play a prepared motion back at film time. */
export namespace AutoMovieMotionPlaybackCompiler {
  /** An independent performance and the exact film times its consumers request. */
  export interface ITracksInput {
    readonly source: IAutoMovieMotionHumanVerdicts.ISource;
    readonly times: readonly number[];
    readonly props: readonly string[];
  }

  /** A sample owns its pose and rigid transform snapshots. */
  export interface ITrackSample {
    readonly time: number;
    readonly poses: Readonly<Record<string, IAutoMoviePose>>;
    readonly props: Readonly<Record<string, IAutoMovieRigidTransform>>;
  }

  /** JSON data returned by the default export of a motion-tracks module. */
  export interface IBakedTracks {
    readonly samples: readonly ITrackSample[];
    readonly verdicts: IHumanVerdictInspectionPacket;
  }

  /** Constant-time exact sample lookup. Treat the returned snapshots as borrowed. */
  export interface ITracksPlayback {
    readonly verdicts: IHumanVerdictInspectionPacket;
    time(t: number): ITrackSample;
  }

  /**
   * Prepare each distinct requested film second once on the source window.
   *
   * Default-export the result from a self-contained TypeScript module in a
   * motion-tracks directory under src/. Include sub-frame and inspection
   * times. Modules must depend only on static imports and perform no runtime
   * I/O. The capture, render and inspect hosts run them serially in Node.
   *
   * A film can use the prepared packet with `humanPerformance: () => playback`
   * and `(playback) => playback.verdicts` as its verdict reader. Keep the live
   * performance when seeking arbitrary clocks or reading bones or custody.
   *
   * @param input The performance, its window and the seconds and props to
   *   sample.
   * @returns The samples in first-requested order and the window's verdicts.
   * @throws {RangeError} When a second lies outside the displayed window.
   */
  export function bake(input: ITracksInput): IBakedTracks {
    return bakeMotionTracks(input);
  }

  /**
   * Index the snapshots once. Reading a time outside the supplied set throws.
   *
   * @param baked The result of {@link bake}.
   * @returns The exact-time reader with the baked verdicts.
   * @throws {Error} When two samples share a second.
   */
  export function hydrate(baked: IBakedTracks): ITracksPlayback {
    return hydrateMotionTracks(baked);
  }

  /**
   * Prepare the posture reader of a prepared motion on the body it was
   * prepared for.
   *
   * @param body The body the motion was prepared for.
   * @param motion The prepared motion.
   * @returns The reader of the posture at an action-local second, from the
   *   inputs, the channels to read and the posture beneath.
   */
  export function prepareRead(
    body: IAutoMovieMotionHumanBody,
    motion: IAutoMovieMotionHumanPrepared,
  ): (
    t: number,
    inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
    channels?: readonly AutoMovieMotionHumanChannel[],
    beneath?: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture {
    return evaluatorPrepareRead(body, motion);
  }

  /**
   * Prepare the track sampler of a prepared motion on the body it was
   * prepared for.
   *
   * @param body The body the motion was prepared for.
   * @param motion The prepared motion.
   * @param still Whether later tracks leave the goals unchanged, so eligible
   *   leg fits can be reused.
   * @returns The sampler.
   */
  export function prepareSample(
    body: IAutoMovieMotionHumanBody,
    motion: IAutoMovieMotionHumanPrepared,
    still: boolean,
  ): Sample {
    return evaluatorPrepareSample(body, motion, still);
  }
}
