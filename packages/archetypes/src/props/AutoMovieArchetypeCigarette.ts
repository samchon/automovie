import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { SmokingPropDraw } from "../internal/handheld-accessories/SmokingPropDraw";

/** Public operations for Auto Movie Archetype Cigarette. */
export namespace AutoMovieArchetypeCigarette {
  /**
   * Inert cigarette proxy with a pinch, filter contact and lit-end locator.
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
      SmokingPropDraw.IParams,
      "id" | "length" | "diameter" | "filter" | "mass"
    > = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeCigarette.Affordance,
    AutoMovieArchetypeCigarette.Dimension
  > {
    const {
      builder,
      d,
    }: ReturnType<
      typeof SmokingPropDraw.prepare<AutoMovieArchetypeCigarette.Affordance>
    > = SmokingPropDraw.prepare<AutoMovieArchetypeCigarette.Affordance>(
      "cigarette",
      params,
      seed,
    );
    const radius: number = d.diameter! / 2;
    const filter: number = d.filter!;
    const length: number = d.length!;
    builder.rod(
      "filter",
      radius,
      AutoMovieEngineVector3.create(0, radius, 0),
      AutoMovieEngineVector3.create(0, radius, filter),
      { color: "#c98f4e" },
    );
    builder.rod(
      "paper",
      radius,
      AutoMovieEngineVector3.create(0, radius, filter),
      AutoMovieEngineVector3.create(0, radius, length),
      { color: "#f1efe8" },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, radius, filter + 0.01),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "precision",
      aperture: 2 * radius,
    });
    builder.affordance({
      id: "mouth",
      kind: "socket",
      direction: "along",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, radius, 0),
        AutoMovieEngineVector3.create(0, 0, -1),
      ),
      extent: null,
    });
    builder.affordance({
      id: "flame",
      kind: "socket",
      direction: "along",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, radius, length),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
    });
    return builder.build(d.mass!);
  }

  /**
   * The affordance ids. The cigarette lies on its side along `+Z`, from the
   * filter's end at `Z = 0` to the lit end at its `length`:
   *
   * - `grip`: the pinch 1 cm beyond the filter, where the fingers hold the
   *   cigarette in a precision grip round its `diameter`. Its frame sits on the
   *   axis with `+Y` up and `+X` along `+Z`; any turn about it is the same
   *   grasp.
   * - `mouth`: the filter's end, a socket the lips take, its `+Y` pointing out
   *   along `-Z`.
   * - `flame`: the lit end, a socket whose `+Y` points out along `+Z`, where a
   *   flame lights it and the ember glows.
   */
  export type Affordance = "flame" | "grip" | "mouth";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "diameter" | "filter" | "length" | "mass";
}
