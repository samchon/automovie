import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieNamedId } from "../core/IAutoMovieNamedId";
import type { IAutoMovieFog } from "../scene/IAutoMovieFog";
import type { IAutoMovieMedium } from "../scene/IAutoMovieMedium";
import type { IAutoMovieStageActor } from "./IAutoMovieStageActor";
import type { IAutoMovieStageCamera } from "./IAutoMovieStageCamera";
import type { IAutoMovieStageSetPiece } from "./IAutoMovieStageSetPiece";

/**
 * A staged performance in a named world.
 *
 * SDFormat World.cc:1235–1242 keeps named lights with the world.
 */
export interface IAutoMovieStage {
  /** Stable scene identity, cited by every registered shot that uses this set. */
  scene: IAutoMovieNamedId;

  /**
   * Human-readable geometric rationale retained beside the authored values;
   * staging does not read it.
   */
  plan: string;

  /**
   * Exactly one placement for every script cast member and none for any other
   * node.
   */
  actors: IAutoMovieStageActor[];

  /** Optional unrigged set geometry, lowered to motionless scene nodes. */
  set?: IAutoMovieStageSetPiece[];

  /** Ground, supports and lighting come from this required environment. */
  readonly environmentId: string;

  /**
   * The set's fog specified by density, range-checked and lowered verbatim.
   * Author this field or `fogVisibility`. Omit both for a scene without fog.
   */
  fog?: IAutoMovieFog;

  /**
   * Calibrate the set's fog by the fraction of the subject color retained at a
   * reference camera-axis depth. Staging solves the FogExp2 law for a finite
   * scene density. Use either this field or `fog`.
   */
  fogVisibility?: IAutoMovieStage.IFogVisibility;

  /**
   * The set's physical haze, range-checked and lowered verbatim to the scene's
   * `medium`. Staging refuses it beside `fog` or `fogVisibility`. Omit it, or
   * give `null`, for clear air.
   */
  medium?: IAutoMovieMedium | null;

  /**
   * Cameras available to the shot and its coverage takes. Staging accepts an
   * empty list, but the shot's compilation refuses a shot whose staged scene has no
   * camera to frame it.
   */
  cameras: IAutoMovieStageCamera[];
}

/** Fog given by visibility distance. */
export namespace IAutoMovieStage {
  /**
   * Fog calibrated by visibility rather than density.
   *
   * Staging solves the FogExp2 law for the scene density that retains
   * `transmittance` of the subject color at `cameraDepthM`.
   */
  export interface IFogVisibility {
    /**
     * Positive finite reference camera-axis depth in metres.
     *
     * @exclusiveMinimum 0
     */
    cameraDepthM: number;

    /**
     * Finite fraction of subject color retained at that depth, in (0, 1]. One
     * produces zero fog density.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    transmittance: number;

    /** Linear fog color approached as transmittance decreases. */
    color: IAutoMovieColor;
  }
}
