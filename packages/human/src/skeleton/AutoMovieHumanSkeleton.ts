import type {
  IAutoMovieHumanParameters,
  IAutoMovieHumanPoseEvaluator,
  IAutoMovieHumanSkeleton,
} from "@automovie/interface";

import { humanSkeletonGenerate } from "../internal/kinematics/skeleton/humanSkeletonGenerate";
import { humanSkeletonPrepare } from "../internal/kinematics/skeleton/humanSkeletonPrepare";

/**
 * Lightweight Human forward kinematics in a +X forward, +Y up and +Z
 * anatomical-left frame. The bind supplies the rest bones a skin follows.
 * Clinical values start at anatomical neutral, and exported placement rotations
 * are relative to the bind.
 */
export namespace AutoMovieHumanSkeleton {
  /**
   * Derive one lightweight Human skeleton and apply its supplied pose. Omitted
   * pose fields use anatomical neutral. Bounds are applied by default. Pass
   * false to evaluate the requested scalars directly. Returns bind bones, posed
   * placements and the changed clamp requests.
   */
  export function generate(
    params: IAutoMovieHumanParameters,
    clamp: boolean | undefined = undefined,
  ): IAutoMovieHumanSkeleton.IOutput {
    return humanSkeletonGenerate(params, clamp);
  }

  /**
   * Prepare a reusable pose evaluator for one fixed Human body. Uses the
   * supplied calibration or calibrates that body and returns metre placements.
   * Optional foot or neck surfaces are prepared only when requested. Full
   * snapshots copy mutable placements. Projected evaluation returns selected
   * bones and clamp records.
   */
  export function prepare(
    params: IAutoMovieHumanParameters,
    options: IAutoMovieHumanSkeleton.IPrepareOptions | undefined = undefined,
  ): IAutoMovieHumanPoseEvaluator {
    return humanSkeletonPrepare(params, options);
  }
}
