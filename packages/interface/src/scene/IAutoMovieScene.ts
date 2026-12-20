import type { IAutoMovieCamera } from "./IAutoMovieCamera";
import type { IAutoMovieFog } from "./IAutoMovieFog";
import type { IAutoMovieMedium } from "./IAutoMovieMedium";
import type { IAutoMovieSceneNode } from "./IAutoMovieSceneNode";

/**
 * A scene names one environment for all its performances.
 *
 * SDFormat World.cc:1235–1242 keeps named lights with the world.
 */
export interface IAutoMovieScene {
  /** Stable id. */
  id: string;

  /** Human / LLM readable name. Null if unnamed. */
  name: string | null;

  /** Placed characters and what each is doing. */
  nodes: IAutoMovieSceneNode[];

  /** Cameras; the first is the default render viewpoint when unspecified. */
  cameras: IAutoMovieCamera[];

  /** Unresolved ground or lighting ownership is a reference error. */
  readonly environmentId: string;

  /**
   * The scene's atmosphere: exponential distance fog ({@link IAutoMovieFog}),
   * the depth cue an exterior needs and the only one that costs no particles.
   *
   * Absent or `null` means no atmosphere. The viewer then leaves `scene.fog`
   * unset, and every offline consumer derives a transmittance of one.
   *
   * ApplySceneFog constructs FogExp2 from this declaration;
   * sceneFogTransmittance predicts the same squared camera-depth law in
   * binary64. Shader precision, rasterization and appearance processing can
   * differ, so the shared formula does not certify identical rendered pixels or
   * numbers. Structural guide passes suspend fog to preserve their geometry
   * channels.
   */
  fog?: IAutoMovieFog | null;

  /**
   * The scene's physical haze ({@link IAutoMovieMedium}), which dims what lies
   * behind it and scatters the scene's lights toward the camera. Absent or
   * `null` means none. A scene carries a fog or a medium, never both; staging
   * refuses both. `applySceneMedium` attaches it to a built scene. A directly
   * rendered film draws it in its linear beauty target, so a draw scene with a
   * medium must supply `optics`. `AutoMovieRenderScenePass.render` has no
   * linear target and refuses it.
   */
  medium?: IAutoMovieMedium | null;
}
