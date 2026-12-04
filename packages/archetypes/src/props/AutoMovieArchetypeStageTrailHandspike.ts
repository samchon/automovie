import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { FIELD_IMPLEMENTS } from "./constants/FIELD_IMPLEMENTS";
import { LongImplementDraw } from "../internal/hand-tool-geometry/LongImplementDraw";

/** Public operations for Auto Movie Archetype Stage Trail Handspike. */
export namespace AutoMovieArchetypeStageTrailHandspike {
  /**
   * Inert handspike display prop with a shaft hold and an end marker.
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
    params: Pick<LongImplementDraw.IParams, "id" | "length" | "mass"> = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageTrailHandspike.Affordance,
    AutoMovieArchetypeStageTrailHandspike.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof LongImplementDraw.prepare<AutoMovieArchetypeStageTrailHandspike.Affordance>
    > =
      LongImplementDraw.prepare<AutoMovieArchetypeStageTrailHandspike.Affordance>(
        "trailHandspike",
        params,
        seed,
      );
    FIELD_IMPLEMENTS.build(
      builder,
      "trailHandspike",
      d.length!,
      d.shaftDiameter! / 2,
      d.mass!,
    );
    return builder.build(d.mass!);
  }

  /**
   * The affordance ids. The handspike stands along `+Y` with its conical lower
   * end at the origin:
   *
   * - `face`: the lower end at the origin, the face set under a gun's trail to
   *   lever it, its `+Y` pointing down out of the end.
   * - `shaft`: the long taper above the 9.5 in cone, a bar both hands hold in a
   *   two-hand grip round its mean diameter, framed at its middle with `+X` up
   *   the lever and `+Y` toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "shaft";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "length" | "mass";
}
