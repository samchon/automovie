import type { IAutoMovieHumanScalpHair } from "@automovie/interface";

import type { IHumanHairDraw } from "./IHumanHairDraw";
import type { IHumanHairProfile } from "./IHumanHairProfile";

/** Scalp hair on one rendered head, staged before it is shown. */
export interface IHumanHairMount {
  /**
   * Prepare the draw of a cut without changing the scene.
   *
   * A colour or representation edit reuses the cut's guides, and a repeated
   * request reuses its buffers. A new cut indexes the cranial wall once and
   * releases the previously staged cut if it was never shown.
   *
   * @returns Null for absent or shaved hair.
   * @throws {RangeError} For every unsupported field together, before any
   *   surface query.
   */
  stage(
    hair: IAutoMovieHumanScalpHair | undefined,
    representation: "direct" | "cards",
  ): IHumanHairDraw | null;

  /**
   * Show the latest staged draw, or remove the hair for null. Showing a new
   * cut releases the buffers of the cut it replaces.
   *
   * @throws {Error} For a draw this mount no longer holds.
   */
  show(draw: IHumanHairDraw | null): void;

  readonly profile: IHumanHairProfile;

  /** Remove the hair and release its buffers and surfaces. Repeat calls do nothing. */
  dispose(): void;
}
