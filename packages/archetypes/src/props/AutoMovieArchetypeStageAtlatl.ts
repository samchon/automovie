import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { LongImplementDraw } from "../internal/hand-tool-geometry/LongImplementDraw";
import { Throwers } from "../internal/handheld-accessories/Throwers";

/** Public operations for Auto Movie Archetype Stage Atlatl. */
export namespace AutoMovieArchetypeStageAtlatl {
  /**
   * Inert atlatl prop with its original display grip and end locator.
   *
   * @param params The optional scene ID and any fixed free dimension in metres
   *   or kilograms.
   * @param seed The seed for the recorded recipe. Without a seed, the draw uses
   *   the original defaults.
   * @returns The model with its named contact frames in model space.
   * @throws {AutoMovieArchetypeRefusal} When the model or a fixed parameter
   *   lies outside its admitted recipe.
   */
  export function create(
    params: Pick<
      LongImplementDraw.IParams,
      "id" | "length" | "width" | "spurSetback" | "gripSetback" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageAtlatl.Affordance,
    AutoMovieArchetypeStageAtlatl.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof LongImplementDraw.prepare<AutoMovieArchetypeStageAtlatl.Affordance>
    > = LongImplementDraw.prepare<AutoMovieArchetypeStageAtlatl.Affordance>(
      "atlatl",
      params,
      seed,
    );
    Throwers.atlatl(builder, d);
    return builder.build(d.mass!);
  }

  /**
   * The affordance ids. The thrower lies along `+Y` from its butt at the
   * origin:
   *
   * - `grip`: the handle at the butt, the `gripSetback` from the butt, a handle
   *   one hand holds in a power grip across the 12 mm shaft, framed at its
   *   middle with `+X` up the shaft and `+Y` toward `-Z`; the grasp exists at
   *   one turn only.
   * - `spur`: the hook the `spurSetback` short of the far end, on the shaft's
   *   `+Z` face, a socket whose groove takes the dart's butt. Its `+Y` points
   *   back along the shaft toward the butt.
   */
  export type Affordance = "grip" | "spur";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "gripSetback"
    | "launchSpeed"
    | "length"
    | "mass"
    | "spurSetback"
    | "width";
}
