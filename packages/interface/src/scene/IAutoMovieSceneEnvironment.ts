import type { AutoMovieToneMapping } from "../cinematics/AutoMovieToneMapping";
import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieSceneShadows } from "./IAutoMovieSceneShadows";

/** Image-based lighting, background, exposure, tone mapping, and shadows. */
export interface IAutoMovieSceneEnvironment {
  /**
   * Equirectangular HDR/LDR asset id, or null for no image-based lighting.
   *
   * How its values are read is {@link imageColorSpace}'s. A scene that names an
   * image is not built without it.
   */
  image: string | null;

  /**
   * How the values of `image` stand for light: `"srgb"` for a picture encoded
   * for a display, `"linear"` for values in proportion to light. Both use the
   * primaries of sRGB.
   *
   * Without it, or with null, the asset check reads a Radiance file as linear
   * and a PNG, JPEG or WebP file as sRGB, and the renderer follows the colour
   * space the loaded texture carries; a texture that carries none is read as
   * sRGB if it holds bytes and as linear otherwise. State it for a file that
   * breaks this rule, such as a 16-bit PNG encoded for a display.
   */
  imageColorSpace?: "srgb" | "linear" | null;

  /** Solid background when `image` is null, or null for transparent black. */
  background: IAutoMovieColor | null;

  /**
   * Non-negative image-based-light intensity.
   *
   * @minimum 0
   */
  intensity: number;

  /** Finite world-Y rotation of the environment in degrees. */
  rotationDeg: number;

  /**
   * World rotation of the environment, a unit quaternion applied after
   * `rotationDeg`. It tilts the horizon of the image, as for a set that stands
   * upright in the scene while its ship heels. Absent or null for a level one.
   */
  rotation?: IAutoMovieQuaternion | null;

  /**
   * Positive renderer exposure multiplier for the compiled-scene pass
   * (`AutoMovieRenderScenePass.render`) and its render budget projection.
   *
   * On the draw path, which delivers a production's film, the draw scene's
   * `optics` owns exposure instead (see {@link IAutoMovieFilmOptics}); this
   * value does not reach a drawn frame there.
   *
   * @exclusiveMinimum 0
   */
  exposure: number;

  /**
   * Beauty-pass tone mapping of the compiled-scene pass
   * (`AutoMovieRenderScenePass.render`) and its render budget projection;
   * structural passes always bypass it.
   *
   * Authoritative over {@link IAutoMovieRenderSpec.toneMapping} for every scene
   * that declares an environment: the curve belongs with the exposure and image
   * lighting it is chosen against, and one render spec spans many scenes. On
   * the draw path the draw scene's `optics` owns the curve instead, because
   * that pass renders into a linear target and applies the film's response
   * last. The curves are {@link AutoMovieToneMapping}'s.
   */
  toneMapping: AutoMovieToneMapping;

  /**
   * Renderer shadow-map policy for physical scene lights.
   *
   * The master switch, and it outranks the lights: `enabled: false` renders no
   * shadow map for this scene's beauty pass however many of its lights declare
   * `castShadow`, and the render budget prices them the same way. A light's
   * `castShadow` and `shadow` settings therefore state what that light would
   * cast; this states whether the scene pays for any of it, which is what lets
   * a draft drop the whole cost without editing every light in the set.
   */
  shadows: IAutoMovieSceneShadows;
}
