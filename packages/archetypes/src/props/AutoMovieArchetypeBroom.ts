import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type LongImplementDraw } from "./internal/LongImplementDraw";
import { AutoMovieArchetypeLongTool } from "./AutoMovieArchetypeLongTool";

/** Public operations for Auto Movie Archetype Broom. */
export namespace AutoMovieArchetypeBroom {
  /**
   * Broom with a low brushing head and a two-hand shaft.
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
    AutoMovieArchetypeBroom.Affordance,
    AutoMovieArchetypeBroom.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof LongImplementDraw.prepare<AutoMovieArchetypeBroom.Affordance>
    > = LongImplementDraw.prepare<AutoMovieArchetypeBroom.Affordance>(
      "broom",
      params,
      seed,
    );
    const radius: number = d.shaftDiameter! / 2;

    LongImplementDraw.groundTool(
      builder,
      {
        width: AutoMovieArchetypeLongTool.HEAD_WIDTH,
        height: 0.08,
        depth: 0.05,
        color: "#c9a24a",
        density: 1,
      },
      { radius, top: d.length! },
    );
    return builder.build(d.mass!);
  }

  /**
   * The affordance ids. The broom stands on its head with the shaft up `+Y`:
   *
   * - `face`: the bristles' underside at the model's origin, the working face
   *   that sweeps the floor. Its `+Y` points down, out of the bristles, and its
   *   `+X` along the 0.3 m wide head.
   * - `shaft`: the whole shaft above the 8 cm head, a bar both hands hold at
   *   places along it in a two-hand grip round the `shaftDiameter`. Its frame
   *   sits on the axis at the shaft's middle, with `+X` up the shaft and `+Y`
   *   toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "shaft";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "length" | "mass" | "shaftDiameter";
}
