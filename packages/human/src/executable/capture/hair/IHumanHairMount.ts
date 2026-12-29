import type { IAutoMovieHumanScalpHair } from "@automovie/interface";

import type { IHumanHairDraw } from "./IHumanHairDraw";
import type { IHumanHairProfile } from "./IHumanHairProfile";

/** Scalp hair on one rendered head, staged before it is shown. */
export interface IHumanHairMount {
  /**
   * Prepare the draw of a cut without changing the scene.
   *
   * A colour edit keeps the growth and rebuilds buffers only for a different blend. A new cut indexes the cranial wall
   * once and releases the previously staged cut if it was never shown.
   *
   * @param seed The person's seed. Omitted, the one of the skin.
   * @returns Null for absent or shaved hair.
   * @throws {RangeError} For every unsupported field together, before any
   *   surface query.
   */
  stage(hair: IAutoMovieHumanScalpHair | undefined, seed?: number): IHumanHairDraw | null;

  /**
   * Show the latest staged draw, or remove the hair for null. Showing a new
   * cut releases the buffers of the cut it replaces.
   *
   * @throws {Error} For a draw this mount no longer holds.
   */
  show(draw: IHumanHairDraw | null): void;

  /**
   * Thin and widen the shown hair for a camera distance in metres, or draw all
   * of it for null, the initial state. Later cuts keep the distance.
   *
   * The first thinning of a buffer adds a morph target to it. Guides are never
   * resampled, and returning to a distance draws the same guides.
   */
  detail(distance: number | null): void;

  readonly profile: IHumanHairProfile;

  /** Remove the hair and release its buffers and surfaces. Repeat calls do nothing. */
  dispose(): void;
}
