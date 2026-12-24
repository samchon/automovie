import type { IAutoMovieBuiltEnvironment } from "../../architecture/IAutoMovieBuiltEnvironment";
import type { IAutoMovieFlameCue } from "../../cinematics/IAutoMovieFlameCue";
import type { IAutoMovieSurfaceGraphicTrack } from "../../cinematics/IAutoMovieSurfaceGraphicTrack";
import type { IAutoMovieModel } from "../../model/IAutoMovieModel";
import type { IAutoMovieCompiledPopulation } from "../../production/population/IAutoMovieCompiledPopulation";
import type { IAutoMovieCompiledEffect } from "../../production/scene/IAutoMovieCompiledEffect";
import type { IAutoMovieSceneDisplay } from "../../scene/IAutoMovieSceneDisplay";
import type { IAutoMovieFontSource } from "../../typography/IAutoMovieFontSource";
import type { IAutoMovieRenderDrawable } from "./IAutoMovieRenderDrawable";

/**
 * Everything one drawn frame is made of, in one record.
 *
 * The semantic mask reads it as one list of drawables, of which each states its
 * name, owner and objects. A new kind adds its record to `drawables`.
 */
export interface IAutoMovieRenderSubject {
  /** Staged scene: ordinary nodes, lights, and the render environment. */
  scene: IAutoMovieSceneDisplay;

  /** Every runtime model cited by a scene node or an instance prototype. */
  models: readonly IAutoMovieModel[];

  /** Structured buildings retained by the compiled shot, if any. */
  environments?: readonly IAutoMovieBuiltEnvironment[];

  /**
   * Compiled populations, drawn as instanced batches that the camera selects. The
   * heroes of a population are nodes of the scene; the other members are none.
   */
  populations?: readonly IAutoMovieCompiledPopulation[];

  /** Bounded builder-owned particle effects drawn as instanced billboards. */
  effects?: readonly IAutoMovieCompiledEffect[];

  /**
   * Pictures the shot shows on `surface` affordances of placed props.
   *
   * Each track paints its whole face rectangle in the mask under
   * `surface-graphic:<node>/<surface>`, owned by `node:<node>`, whatever its
   * layers hold. Shot admission keeps one track per node and surface, so the id
   * is unique within the subject.
   */
  surfaceGraphics?: readonly IAutoMovieSurfaceGraphicTrack[];

  /**
   * Flames the shot draws. Each paints its flame mesh in the mask under
   * `flame:<node>/<id>`, owned by `node:<node>`; shot admission keeps cue ids
   * unique, so the id is unique within the subject.
   */
  flames?: readonly IAutoMovieFlameCue[];

  /**
   * Anything else the frame draws, whatever it is: hair, smoke, the surface
   * of a pond, a bed of ferns, a crowd of another program. The mask paints each in
   * its own colour without knowing its kind.
   */
  drawables?: readonly IAutoMovieRenderDrawable[];

  /** Font sources the surface graphics' text layers name; omitted means none. */
  fonts?: readonly IAutoMovieFontSource[];
}
