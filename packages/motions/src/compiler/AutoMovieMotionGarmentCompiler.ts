import type {
  IAutoMovieConstraintError,
  IAutoMovieError,
  IAutoMovieGarmentClosure,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentTopology,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieMotionGarmentClosures as Closures } from "../garment/AutoMovieMotionGarmentClosures";
import type { AutoMovieMotionGarmentDressing as Dressing } from "../garment/AutoMovieMotionGarmentDressing";
import type { AutoMovieMotionGarmentPose as Pose } from "../garment/AutoMovieMotionGarmentPose";
import type { ICurvedTrack as ICurved } from "../internal/motion-compiler/garment/ICurvedTrack";
import { prepareGarmentCarry } from "../internal/motion-compiler/garment/prepareGarmentCarry";
import { prepareGarmentClosures } from "../internal/motion-compiler/garment/prepareGarmentClosures";
import { prepareGarmentDressing } from "../internal/motion-compiler/garment/prepareGarmentDressing";
import { recordFollowedGarment } from "../internal/motion-compiler/garment/recordFollowedGarment";
import { recordGarmentHistory } from "../internal/motion-compiler/garment/recordGarmentHistory";

/** Record, carry, dress and close garments over a performance. */
export namespace AutoMovieMotionGarmentCompiler {
  /**
   * A garment track over a non-linear interval: the same analytical path
   * serves its admission and its replay.
   */
  export type ICurvedTrack = ICurved;

  /**
   * Read a followed garment from its performance as a garment history.
   *
   * @param performance The performance's soft bodies and its end.
   * @param props The followed garment.
   * @returns The history, or the findings.
   */
  export function followed(
    performance: Pick<IAutoMovieMotionHumanPerformance.IView, "soft" | "end">,
    props: Pose.IFollowed,
  ): IAutoMovieResult<IAutoMovieGarmentHistory, IAutoMovieMotionError, IAutoMovieGarmentHistory | null> {
    return recordFollowedGarment(performance, props);
  }

  /**
   * Record a garment's accepted poses once, as a history read at any second of
   * its accepted prefix.
   *
   * @param track The garment's track, linear or curved.
   * @returns The history, or the findings.
   */
  export function history(track: Pose.ITrack | ICurvedTrack): Pose.Result {
    return recordGarmentHistory(track);
  }

  /**
   * Carry a garment whose shape stays fixed in its support's frame.
   *
   * @param track The garment, its support keys, its curve shape, its fitter and
   *   its sweep check.
   * @returns The carried history with its material reader, or the findings.
   */
  export function carry(
    track: Pose.ICarry,
  ): IAutoMovieResult<Pose.ICarried, IAutoMovieError, null> {
    return prepareGarmentCarry(track);
  }

  /**
   * Check a garment's material custody from hanger to grip to wearer and back,
   * and both cuff passages, at every key.
   *
   * @param params The material history, its supports in order and its passages.
   * @returns The dressing, or the findings.
   */
  export function dressing(
    params: Dressing.IParams,
  ): IAutoMovieResult<Dressing.IPrepared, IAutoMovieMotionError, null> {
    return prepareGarmentDressing(params);
  }

  /**
   * Bind a garment's closures by chart and retained flat vertex.
   *
   * @param mesh The garment's topology.
   * @param sites The closure sites.
   * @param mechanism The closing mechanism.
   * @returns The closure state, or the constraint findings.
   */
  export function closures(
    mesh: IAutoMovieGarmentTopology,
    sites: readonly IAutoMovieGarmentClosure[],
    mechanism: Closures.IMechanism,
  ): IAutoMovieResult<Closures.IState, IAutoMovieConstraintError, null> {
    return prepareGarmentClosures(mesh, sites, mechanism);
  }
}
