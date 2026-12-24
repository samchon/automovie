import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createIceHockeyStickArchetype } from "../../../internal/sport-implements/createIceHockeyStickArchetype";
import type { AutoMovieArchetypeStick } from "./AutoMovieArchetypeStick";

/** Canonical producer and authoring contract for IceHockeyStick. */
export namespace AutoMovieArchetypeIceHockeyStick {
  /**
   * An ice hockey stick with a blade face and a two-hand shaft grip.
   *
   * The blade lies flat on the ice from the heel at the model origin along +X, or
   * along -X for a player who shoots right. Its striking face points +Z, toward
   * which it curves to the toe. The shaft leans away from the toe by the stick's
   * lie, so that the player stands on the heel's side.
   *
   * @param params The optional identifier and dimensions fixed within their
   *   recorded bands.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeIceHockeyStick.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeIceHockeyStick.Affordance,
    AutoMovieArchetypeStick.Dimension
  > {
    return createIceHockeyStickArchetype(params, seed);
  }
  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "bladeThickness"
    | "curve"
    | "depth"
    | "head"
    | "length"
    | "lie"
    | "mass"
    | "neck"
    | "reach"
    | "width";

  /**
   * The affordance ids:
   *
   * - `blade`: the middle of the blade's striking face, where the stick meets the
   *   puck. Its `+Y` points along `+Z` and its `+X` along the blade away from the
   *   heel. The contact is the blade's length (`reach`) across and its height
   *   (`head`) deep.
   * - `grip`: the whole rectangular shaft above the heel, held by both hands.
   *   Its frame sits on the shaft's axis at the shaft's middle, with `+X` up
   *   the shaft and `+Y` toward `+Z`, the face's side. The hands pinch the
   *   shaft's depth (`depth`), and its two flat faces make the grasp repeat
   *   after half a turn.
   */
  export type Affordance = "blade" | "grip";

  /**
   * The identifier, the measured weight and blade, the side the player shoots
   * from, and any size stated in place of its reference.
   */
  export type IParams = {
    location: IAutoMovieCompilerLocation;
    mass: number;
    bladeThickness: number;

    /**
     * The side of the player the blade lies on; `left` when absent. The toe
     * points away from the player to that side.
     */
    hand?: "left" | "right";
  } & Pick<AutoMovieArchetypeStick.IMeasurements, "id" | Dimension>;
}
