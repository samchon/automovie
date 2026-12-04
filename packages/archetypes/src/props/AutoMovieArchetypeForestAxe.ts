import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { ForestAxe } from "../internal/hand-tool-geometry/ForestAxe";
import { LongImplementDraw } from "../internal/hand-tool-geometry/LongImplementDraw";

/** Public operations for Auto Movie Archetype Forest Axe. */
export namespace AutoMovieArchetypeForestAxe {
  /**
   * Forest axe with a shaft hold and a head-face marker.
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
      "id" | "length" | "edge" | "headLength" | "headMass" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeForestAxe.Affordance,
    AutoMovieArchetypeForestAxe.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof LongImplementDraw.prepare<AutoMovieArchetypeForestAxe.Affordance>
    > = LongImplementDraw.prepare<AutoMovieArchetypeForestAxe.Affordance>(
      "forestAxe",
      params,
      seed,
    );
    ForestAxe.build(builder, d);
    return builder.build(d.mass!);
  }

  /**
   * The affordance ids. The axe stands on its head with the handle up `+Y` and
   * the blade toward `+Z`:
   *
   * - `face`: the cutting edge at the head's `+Z` end, halfway up it, the working
   *   face that strikes. Its `+Y` points out along `+Z` and its `+X` up the
   *   edge, which is the head's height (`edge`) long.
   * - `shaft`: the handle above the head, a bar both hands hold in a two-hand
   *   grip, the lead hand sliding along it. Its frame sits on the axis at the
   *   handle's middle, with `+X` up the handle and `+Y` toward `-Z`; any turn
   *   about it is the same grasp.
   */
  export type Affordance = "face" | "shaft";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "edge"
    | "headLength"
    | "headMass"
    | "length"
    | "mass";
}
