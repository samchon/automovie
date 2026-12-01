import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { LongImplementDraw } from "./internal/LongImplementDraw";
import { AutoMovieArchetypeLongTool } from "./AutoMovieArchetypeLongTool";

/** Creates a Daiwa Ninja X spinning rod archetype standing on its butt. */
export namespace AutoMovieArchetypeFishingRod {
  /**
   * Fishing rod standing on its butt, with a lower grip and an axial tip.
   *
   * @param params The optional scene ID, shaft diameter in metres and Daiwa
   *   model of the rendered rod.
   * @param seed The seed for the recorded recipe. Without a seed, the draw uses
   *   the original defaults.
   * @returns The model with its named contact frames in model space.
   * @throws {AutoMovieArchetypeRefusal} When the model or a fixed parameter
   *   lies outside its admitted recipe.
   */
  export function create(
    params: AutoMovieArchetypeFishingRod.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeFishingRod.Affordance,
    AutoMovieArchetypeFishingRod.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof LongImplementDraw.prepare<AutoMovieArchetypeFishingRod.Affordance>
    > = LongImplementDraw.prepare<AutoMovieArchetypeFishingRod.Affordance>(
      "fishingRod",
      params,
      seed,
    );
    const length: number = d.length!;
    const radius: number = d.shaftDiameter! / 2;
    builder.rod(
      "rod",
      radius,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, length, 0),
      {
        color: "#2c2f33",
      },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          AutoMovieArchetypeLongTool.ROD_GRIP / 2,
          0,
        ),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: 2 * radius,
      length: AutoMovieArchetypeLongTool.ROD_GRIP,
    });
    builder.affordance({
      id: "tip",
      kind: "surface",
      direction: "along",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, length, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass!);
  }

  /* The contacts and dimensions of {@link AutoMovieArchetypeFishingRod}. */
  /** The original producer parameters. */
  export interface IParams {
    /** The fishing rod identifier, unique within its scene. */
    id?: string;
    /** The shaft diameter in metres when fixed by the author. */
    shaftDiameter?: number;
    /** The Daiwa Ninja X spinning rod model; omitted for seeded selection. */
    model?: LongImplementDraw.Model;
  }

  /**
   * The affordance ids. The rod stands on its butt along `+Y`:
   *
   * - `grip`: the rod's lowest 0.12 m from the butt, a handle one hand holds in a
   *   power grip round the `shaftDiameter`. Its frame sits on the axis at the
   *   grip's middle, with `+X` up the rod and `+Y` toward `-Z`; any turn about
   *   it is the same grasp.
   * - `tip`: the rod's end at its `length`, an unrotated working surface whose
   *   `+Y` runs out along the rod, the point a cast swings.
   */
  export type Affordance = "grip" | "tip";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "length" | "mass" | "shaftDiameter";
}
