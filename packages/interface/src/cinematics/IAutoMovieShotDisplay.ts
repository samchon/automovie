import type { IAutoMovieClip } from "../core/IAutoMovieClip";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieFontSource } from "../typography/IAutoMovieFontSource";
import type { IAutoMovieCameraIntent } from "./IAutoMovieCameraIntent";
import type { IAutoMovieFlameCue } from "./IAutoMovieFlameCue";
import type { IAutoMovieFootfall } from "./IAutoMovieFootfall";
import type { IAutoMoviePracticalSurfaceTrack } from "./IAutoMoviePracticalSurfaceTrack";
import type { IAutoMovieShotPerformance } from "./IAutoMovieShotPerformance";
import type { IAutoMovieSurfaceGraphicTrack } from "./IAutoMovieSurfaceGraphicTrack";

/**
 * Detached shot on its local clock, before a cut chooses visible spans.
 *
 * @todo Waits for the compiler to compile a shot from one declaration into one
 *   record. Then that declaration or that record replaces this type.
 */
export interface IAutoMovieShotDisplay {
  id: string;
  name: string | null;
  scene: string;
  duration: number;
  camera: string;
  cameraIntent?: IAutoMovieCameraIntent[];
  cameraMotion: IAutoMovieClip | null;
  objectMotions: IAutoMovieClip[];
  lightMotions?: IAutoMovieClip[];
  performances: IAutoMovieShotPerformance[];
  footfalls?: IAutoMovieFootfall[];
  practicalSurfaces?: IAutoMoviePracticalSurfaceTrack[];
  surfaceGraphics?: IAutoMovieSurfaceGraphicTrack[];
  fonts?: IAutoMovieFontSource[];
  flames?: IAutoMovieFlameCue[];
  /**
   * The contacts that a calculation recorded, from which a sound takes its strength.
   * Empty, it is read from the drawn paths.
   */
  interactions: readonly IAutoMovieShotDisplay.IInteraction[];
}

export namespace IAutoMovieShotDisplay {
  /** One recorded contact of two bodies. */
  export interface IInteraction {
    readonly shotSecond: number;

    /** Scene node that strikes, or null when none is known. */
    readonly striker: string | null;

    /** Scene node that is struck, or null when none is known. */
    readonly target: string | null;

    /** World velocity of the striker at the contact in metres per second. Null when it was not observed, zero when it stood still. */
    readonly velocity: Readonly<IAutoMovieVector3> | null;
  }
}
