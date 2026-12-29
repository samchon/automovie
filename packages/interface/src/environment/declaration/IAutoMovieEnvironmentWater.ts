import type { IAutoMovieFluidWavesGerstner } from "../../fluid/IAutoMovieFluidWavesGerstner";
import type { IAutoMovieFluidWavesSea } from "../../fluid/IAutoMovieFluidWavesSea";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMedium } from "../../scene/IAutoMovieMedium";
import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentGrade } from "./IAutoMovieEnvironmentGrade";
import type { IAutoMovieEnvironmentOutline } from "./IAutoMovieEnvironmentOutline";

/** Still water with a level shore, on which nobody walks. */
export interface IAutoMovieEnvironmentWater {
  /** Id, unique among the terrain's waters. */
  id: string;

  /** Its surface, strictly inside the parcel. */
  outline: IAutoMovieEnvironmentOutline;

  /** Its level in the terrain's frame, metres. */
  height: number;

  /**
   * How deep its bed lies under its level, the same everywhere, metres. When absent,
   * the bed is not known, and no plant stands in it.
   *
   * @minimum 0
   */
  depth?: number;

  /** How the shore returns to the relief. */
  grade: IAutoMovieEnvironmentGrade;

  /** Its face. */
  finish: IAutoMovieEnvironmentFinish;

  /** Optional region path containing or naming this water body. */
  readonly region?: readonly [string, ...string[]];

  /** Optional wave law shared by ground, fluid buoyancy, and picture readers (#8829). */
  readonly waves?: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea;

  /** Optional steady current velocity in the water's local frame, metres per second (#8829). */
  readonly flow?: IAutoMovieVector3;

  /** Optional anchor path holding the still surface square to gravity on a leaning place (#8829). */
  readonly levelAnchor?: readonly [string, ...string[]];

  /** True for an unbounded sea extending beyond parcel limits (#8829). */
  readonly unbounded?: boolean;

  /** Optional underwater participating medium applied when a camera lies below the surface (#8829). */
  readonly medium?: IAutoMovieMedium;
}
