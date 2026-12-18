import type { IAutoMovieFilmPassPlan } from "@automovie/interface";

import { filmGlareLevels } from "../internal/film-pass/filmGlareLevels";
import { planFilmMediumTarget } from "../internal/film-pass/planFilmMediumTarget";
import { planFilmOcclusionTargets } from "../internal/film-pass/planFilmOcclusionTargets";
import { planFilmPasses } from "../internal/film-pass/planFilmPasses";
import { planFilmProbeTargets } from "../internal/film-pass/planFilmProbeTargets";
import { planFilmResponseTargets } from "../internal/film-pass/planFilmResponseTargets";
import { planFilmSampleTargets } from "../internal/film-pass/planFilmSampleTargets";

/**
 * The passes and GPU targets of a directly rendered film's stage.
 *
 * `plan` lists every pass of a film; the other functions give the targets of
 * one pass to the renderer that allocates it. Both read the same declarations.
 */
export namespace AutoMovieCoreFilmPass {
  /**
   * List the passes a film asks for at one raster, with the targets each holds
   * and the scenes and quads each draws in one frame.
   */
  export function plan(
    props: IAutoMovieFilmPassPlan.IProps,
  ): IAutoMovieFilmPassPlan {
    return planFilmPasses(props);
  }

  /**
   * The response's targets: the linear frame with its depth texture, then the
   * glare pyramid and one pair per kernel when the film glares.
   */
  export function responseTargets(
    width: number,
    height: number,
    glare: boolean,
  ): IAutoMovieFilmPassPlan.ITarget[] {
    return planFilmResponseTargets(width, height, glare);
  }

  /** The two sums that average sub-frame samples. */
  export function sampleTargets(
    width: number,
    height: number,
  ): [IAutoMovieFilmPassPlan.ITarget, IAutoMovieFilmPassPlan.ITarget] {
    return planFilmSampleTargets(width, height);
  }

  /** The normal, raw and blurred targets of ambient occlusion, in that order. */
  export function occlusionTargets(
    width: number,
    height: number,
  ): [
    IAutoMovieFilmPassPlan.ITarget,
    IAutoMovieFilmPassPlan.ITarget,
    IAutoMovieFilmPassPlan.ITarget,
  ] {
    return planFilmOcclusionTargets(width, height);
  }

  /** The cube faces a probe bake draws and the texture its grid is stored in. */
  export function probeTargets(
    count: number,
  ): [IAutoMovieFilmPassPlan.ITarget, IAutoMovieFilmPassPlan.ITarget] {
    return planFilmProbeTargets(count);
  }

  /** The target a participating medium is marched into. */
  export function mediumTarget(
    width: number,
    height: number,
  ): IAutoMovieFilmPassPlan.ITarget {
    return planFilmMediumTarget(width, height);
  }

  /**
   * The pyramid level each glare kernel is blurred at, in the order of
   * `AutoMovieCoreFilmGlareKernels`.
   */
  export function glareLevels(height: number): number[] {
    return filmGlareLevels(height);
  }
}
