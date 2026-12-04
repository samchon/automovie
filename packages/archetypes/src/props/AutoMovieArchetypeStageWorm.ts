import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { FIELD_IMPLEMENTS } from "./constants/FIELD_IMPLEMENTS";
import { LongImplementDraw } from "../internal/hand-tool-geometry/LongImplementDraw";

/** Public operations for Auto Movie Archetype Stage Worm. */
export namespace AutoMovieArchetypeStageWorm {
  /**
   * Inert worm display prop with a shaft hold and an end marker.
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
      "id" | "length" | "shaftDiameter" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageWorm.Affordance,
    AutoMovieArchetypeStageWorm.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof LongImplementDraw.prepare<AutoMovieArchetypeStageWorm.Affordance>
    > = LongImplementDraw.prepare<AutoMovieArchetypeStageWorm.Affordance>(
      "worm",
      params,
      seed,
    );
    FIELD_IMPLEMENTS.build(
      builder,
      "worm",
      d.length!,
      d.shaftDiameter! / 2,
      d.mass!,
    );
    return builder.build(d.mass!);
  }

  /**
   * The affordance ids. The worm stands along `+Y` with its iron coil at the
   * origin:
   *
   * - `face`: the coil's point at the origin, the working end that draws a charge
   *   out of the bore, its `+Y` pointing down along the tool.
   * - `shaft`: the ash staff above the 9 in iron, a bar both hands hold in a
   *   two-hand grip round its 1.5 in, framed at its middle with `+X` up the
   *   staff and `+Y` toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "shaft";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "length" | "mass" | "shaftDiameter";
}
