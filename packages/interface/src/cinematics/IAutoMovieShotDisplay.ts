import type { IAutoMovieClip } from "../core/IAutoMovieClip";
import type { IAutoMoviePerformanceReader } from "../motion/IAutoMoviePerformanceReader";
import type { IAutoMovieFontSource } from "../typography/IAutoMovieFontSource";
import type { IAutoMovieCameraIntent } from "./IAutoMovieCameraIntent";
import type { IAutoMovieFlameCue } from "./IAutoMovieFlameCue";
import type { IAutoMovieFootfall } from "./IAutoMovieFootfall";
import type { IAutoMoviePolygonBodyCue } from "./IAutoMoviePolygonBodyCue";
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
  polygonBodyCues?: IAutoMoviePolygonBodyCue[];
  surfaceGraphics?: IAutoMovieSurfaceGraphicTrack[];
  fonts?: IAutoMovieFontSource[];
  flames?: IAutoMovieFlameCue[];
  /** Physical evidence retains its film time and any missing speed. */
  interactions: readonly IAutoMovieShotDisplay.IInteraction[];
}

export namespace IAutoMovieShotDisplay {

  export interface IInteraction {
    readonly shotSecond: number;
    readonly interaction: IAutoMoviePerformanceReader.IInteraction;
  }
}
