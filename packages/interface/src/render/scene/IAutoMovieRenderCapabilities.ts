import type { IAutoMovieLight } from "../../scene/IAutoMovieLight";
import type { IAutoMovieSceneShadows } from "../../scene/IAutoMovieSceneShadows";

/**
 * What one drawing backend can do, stated by that backend.
 *
 * A design reads it before it chooses, and a check that needs a limit takes it
 * from here. The declarations of a scene, a material or a film carry no limit
 * of a backend themselves, so a backend that can do more needs no other
 * contract.
 */
export interface IAutoMovieRenderCapabilities {
  /**
   * Shadow filters the backend can draw for each kind of light. A kind left out
   * casts no shadow map.
   */
  shadowFilters: Readonly<
    Partial<
      Record<IAutoMovieLight["type"], readonly IAutoMovieSceneShadows["type"][]>
    >
  >;

  /**
   * Longest edge of one texture, in pixels.
   *
   * @type int64
   * @minimum 1
   */
  textureEdge: number;

  /**
   * How many coordinate sets of a mesh its textures can read. A material that
   * reads a set beyond them is refused by this backend alone.
   *
   * @type int64
   * @minimum 1
   */
  coordinateSets: number;
}
