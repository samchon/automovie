import type { IAutoMovieFilmOptics } from "../../cinematics/IAutoMovieFilmOptics";
import type { IAutoMovieFilmShading } from "../../cinematics/IAutoMovieFilmShading";

/**
 * The directly rendered film's camera response and indirect shading at its most
 * demanding second, as the render inventory prices the film stage's GPU targets
 * and the further passes it draws.
 *
 * A draw scene returns `optics` and `shading` per second, and the stage
 * allocates what `AutoMovieCoreFilmPass.plan` lists for them. The caller supplies, for the shot measured, optics with the largest `samples` any
 * second sets and, if any second glares, a `glare` with the most and widest
 * kernels, and the shading whose members
 * are every member any second asks for, with the largest probe grid any second
 * bakes, so the budget holds at every second.
 *
 * `AutoMovieCoreRenderMeasure.measureAutoMovieRenderFilmStage` in the engine
 * reads it; it is not admitted there, because the draw host admits each
 * second's own values.
 */
export interface IAutoMovieRenderFilm {
  /** The optics of the most demanding second. */
  optics: IAutoMovieFilmOptics;

  /** The union of the shading every second asks for; absent asks for none. */
  shading?: IAutoMovieFilmShading;
}
