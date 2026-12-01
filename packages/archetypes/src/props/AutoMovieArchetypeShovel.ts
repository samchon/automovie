import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type LongImplementDraw } from "./internal/LongImplementDraw";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeLongTool } from "./AutoMovieArchetypeLongTool";

/** Public operations for Auto Movie Archetype Shovel. */
export namespace AutoMovieArchetypeShovel {
  /**
   * Shovel resting on its blade edge with a two-hand shaft and top D grip.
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
    AutoMovieArchetypeShovel.Affordance,
    AutoMovieArchetypeShovel.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof LongImplementDraw.prepare<AutoMovieArchetypeShovel.Affordance>
    > = LongImplementDraw.prepare<AutoMovieArchetypeShovel.Affordance>(
      "shovel",
      params,
      seed,
    );
    const radius: number = d.shaftDiameter! / 2;
    const length: number = d.length!;
    const top: number = length - 0.1;

    LongImplementDraw.groundTool(
      builder,
      {
        width: AutoMovieArchetypeLongTool.BLADE_WIDTH,
        height: 0.29,
        depth: 0.004,
        color: "#6c7076",
        density: 8,
      },
      { radius, top },
    );

    // The D grip: a cross bar held from above, joined to the shaft by its yoke.
    builder.rod(
      "grip",
      radius,
      AutoMovieEngineVector3.create(
        -AutoMovieArchetypeLongTool.D_GRIP / 2,
        length - radius,
        0,
      ),
      AutoMovieEngineVector3.create(
        AutoMovieArchetypeLongTool.D_GRIP / 2,
        length - radius,
        0,
      ),
      { color: "#b98d5b" },
    );
    builder.box(
      "yoke",
      AutoMovieEngineVector3.create(0.12, 0.1 - 2 * radius, 0.01),
      AutoMovieEngineVector3.create(0, top + (0.1 - 2 * radius) / 2, 0),
      { color: "#b98d5b", density: 0.2 },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, length - radius, 0),
      ),
      extent: null,
      grip: "power",
      aperture: 2 * radius,
      length: AutoMovieArchetypeLongTool.D_GRIP,
    });
    return builder.build(d.mass!);
  }

  /**
   * The affordance ids. The shovel stands on its blade's edge with the shaft up
   * `+Y`:
   *
   * - `face`: the blade's lower edge at the model's origin, the working face that
   *   cuts into the ground. Its `+Y` points down and its `+X` along the 0.22 m
   *   wide blade.
   * - `shaft`: the shaft from the 0.29 m blade's top to the D grip's yoke, a bar
   *   both hands hold in a two-hand grip round the `shaftDiameter`. Its frame
   *   sits on the axis at the shaft's middle, with `+X` up the shaft and `+Y`
   *   toward `-Z`; any turn about it is the same grasp.
   * - `grip`: the D grip's cross bar at the top, 0.11 m long along `X`, a handle
   *   one hand holds from above in a power grip. Its frame is unrotated on the
   *   bar's axis, so `+X` runs along the bar.
   */
  export type Affordance = "face" | "grip" | "shaft";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "length" | "mass" | "shaftDiameter";
}
