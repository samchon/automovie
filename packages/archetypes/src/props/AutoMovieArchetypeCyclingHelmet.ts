import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type WornPropDraw } from "./internal/WornPropDraw";
import { createCyclingHelmet as createCyclingHelmetImplementation } from "./internal/createCyclingHelmet";

/** Constructs a cycling helmet with a crown hold and crown seat. */
export namespace AutoMovieArchetypeCyclingHelmet {
  /**
   * Build a cycling helmet with its rim at model Y zero and front along `+Z`.
   *
   * The `hold` faces up from the top of the shell: a power grasp taken palm
   * down on the crown from above, the fingers ahead along `+Z` and closing on
   * the dome, by either hand. It lifts the helmet off its rim and sets it on
   * the head with the same grasp. The `wear` socket faces down from the inside
   * crown, 0.02 metres below the shell top.
   *
   * @param params Optional ID and shell width, depth, height or mass admitted
   *   by the bands. The default ID is `wearable`.
   * @param seed Numeric seed for omitted values. Omit it for a 0.21 metre shell
   *   width, 0.27 metre depth and 0.15 metre height.
   * @returns The shell with a crown grasp and model-space wearing socket.
   * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
   */
  export function create(
    params?: IParams,
    seed?: number,
  ): AutoMovieArchetype<Affordance, Dimension> {
    return createCyclingHelmetImplementation(params, seed);
  }

  /** The optional scene ID and any fixed shell dimension or mass. */
  export type IParams = Pick<
    WornPropDraw.IParams,
    "id" | "width" | "depth" | "height" | "mass"
  >;

  /** Crown `hold` from above and downward crown `wear` socket. */
  export type Affordance = "hold" | "wear";

  /**
   * Shell width along X, front-to-back depth along Z and height along Y in
   * metres. Mass is in kilograms.
   */
  export type Dimension = "depth" | "height" | "mass" | "width";
}
