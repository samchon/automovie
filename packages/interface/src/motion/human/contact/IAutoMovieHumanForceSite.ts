import type { AutoMovieHumanoidRegion } from "../../../skeleton/AutoMovieHumanoidRegion";
import type { IAutoMovieHumanForceSiteBonePoint } from "./IAutoMovieHumanForceSiteBonePoint";
import type { IAutoMovieHumanForceSiteRegion } from "./IAutoMovieHumanForceSiteRegion";

/**
 * A force application site on a person: a humanoid surface region or a point in
 * a named bone's local frame, measured in metres.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export type IAutoMovieHumanForceSite =
  | IAutoMovieHumanForceSiteRegion
  | IAutoMovieHumanForceSiteBonePoint;

/** The authored forms of a force site. */
export namespace IAutoMovieHumanForceSite {
  /**
   * A force site as authored: tagged, or a bare region name, which is read as
   * `{ type: "region", region }`.
   */
  export type Input = IAutoMovieHumanForceSite | AutoMovieHumanoidRegion;
}
