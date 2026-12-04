import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";
import { buildCartConstruction } from "../internal/wheeled-carriages/buildCartConstruction";
import { buildCartLimber } from "../internal/wheeled-carriages/buildCartLimber";

/** Canonical producer and authoring contract for Limber. */
export namespace AutoMovieArchetypeLimber {
  /**
   * Two-wheeled towing limber.
   *
   * The forward draw contact leads along +Z from the axle. The rear coupling
   * and placed chest move with its frame.
   *
   * @param params The scene identity and the dimensions and catalogue choices
   *   this carrier admits.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypeLimber.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeLimber.Affordance,
    AutoMovieArchetypeLimber.Dimension
  > {
    return buildCartConstruction("limber", params, seed, buildCartLimber);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "length"
    | "mass"
    | "poleLength"
    | "track"
    | "wheelDiameter";

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. This producer builds `coupling`,
   * `chest`, `seat`, `pintle`, `leftSpin` and `rightSpin`.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /**
   * The model's scene id and overrides of the wheel diameter, track, length,
   * pole length and mass.
   */
  export type IParams = Pick<
    AutoMovieArchetypeCart.IParams,
    "id" | "wheelDiameter" | "track" | "length" | "poleLength" | "mass"
  >;
}
