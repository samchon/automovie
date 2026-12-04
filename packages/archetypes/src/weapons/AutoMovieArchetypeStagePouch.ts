import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeHolster } from "./AutoMovieArchetypeHolster";
import { CartridgeBox } from "../internal/stage-mechanisms/CartridgeBox";
import { StageCarrierConstruction } from "../internal/stage-prop-geometry/StageCarrierConstruction";

/** Public operations for Auto Movie Archetype Stage Pouch. */
export namespace AutoMovieArchetypeStagePouch {
  /**
   * Worn stage pouch.
   *
   * A costume box with a separately articulated lid, belt or strap hooks and
   * individually addressed display-token sites.
   *
   * @param params The scene id, optional display dimensions and this carrier's
   *   own fit options.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypeStagePouch.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStagePouch.Affordance,
    AutoMovieArchetypeStagePouch.Dimension
  > {
    return StageCarrierConstruction(
      "pouch",
      params,
      seed,
      (builder, d, slots) => {
        CartridgeBox.lay(
          builder,
          d,
          slots,
          StageCarrierConstruction.facingWearer,
        );
      },
    );
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "depth" | "length" | "mass" | "thickness" | "width";

  /**
   * The carriers' shared affordance ids, documented on
   * `AutoMovieArchetypeHolster.Affordance`. This producer builds `belt`,
   * `strap`, `lid` and the twenty slots `slot1` to `slot20`.
   */
  export type Affordance = AutoMovieArchetypeHolster.Affordance;

  /**
   * The model's scene id and overrides of the pouch's length, thickness, depth,
   * width and mass.
   */
  export type IParams = Pick<
    AutoMovieArchetypeHolster.IParams,
    "id" | "length" | "thickness" | "depth" | "width" | "mass"
  >;
}
