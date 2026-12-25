import type { IAutoMovieSpaceLayer } from "../../architecture/IAutoMovieSpaceLayer";
import type { IAutoMovieCompiledPopulation } from "../../production/population/IAutoMovieCompiledPopulation";
import type { IAutoMovieSceneDisplay } from "../../scene/IAutoMovieSceneDisplay";
import type { IAutoMovieRenderDrawable } from "./IAutoMovieRenderDrawable";

/**
 * Everything one drawn frame is made of, as the semantic mask reads it.
 *
 * Only what gives more than one name has a list of its own: the nodes of a scene, the parts
 * of a building that own each other, and the members of a population. All else is a drawable,
 * so a new kind of matter needs no change here.
 */
export interface IAutoMovieRenderContent {
  /** Staged scene: ordinary nodes, lights, and the render environment. */
  scene: IAutoMovieSceneDisplay;

  /**
   * Layers of spaces over what the shot stages, if any. `environment.spaceLayers` of the
   * compiler gives those of a place.
   */
  environments?: readonly IAutoMovieSpaceLayer[];

  /**
   * Compiled populations, drawn as instanced batches that the camera selects. The
   * heroes of a population are nodes of the scene; the other members are none.
   */
  populations?: readonly IAutoMovieCompiledPopulation[];

  /**
   * Anything else the frame draws, whatever it is: a flame, smoke, the picture on a screen,
   * hair, the surface of a pond, a bed of ferns, a crowd of another program. The mask paints
   * each in its own colour without knowing its kind.
   *
   * `AutoMovieFilmRenderNode` gives those of the flames, the surface graphics and the
   * particles of a film.
   */
  drawables?: readonly IAutoMovieRenderDrawable[];
}
