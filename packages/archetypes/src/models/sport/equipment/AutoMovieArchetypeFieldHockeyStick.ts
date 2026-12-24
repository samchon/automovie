import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createFieldHockeyStickArchetype } from "../../../internal/sport-implements/createFieldHockeyStickArchetype";
import type { AutoMovieArchetypeStick } from "./AutoMovieArchetypeStick";

/** Canonical producer and authoring contract for FieldHockeyStick. */
export namespace AutoMovieArchetypeFieldHockeyStick {
  /**
   * A field hockey stick, flat in front and rounded behind, whose head is bent
   * into a J.
   *
   * The shaft stands along +Y over the origin with the bend's foot on the ground.
   * The playing face points +Z and the toe points -X. Every stick is right-handed:
   * the Rules let only the side to the player's left be flat, with the toe pointing
   * away from the player.
   *
   * @param params The optional identifier and dimensions fixed within their
   *   recorded bands.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeFieldHockeyStick.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFieldHockeyStick.Affordance,
    AutoMovieArchetypeStick.Dimension
  > {
    return createFieldHockeyStickArchetype(params, seed);
  }
  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "depth"
    | "edge"
    | "gripLength"
    | "handleDiameter"
    | "head"
    | "length"
    | "mass"
    | "ridge"
    | "toeLength"
    | "width";

  /**
   * The affordance ids:
   *
   * - `blade`: the flat playing face at the lowest part of the bend, where the
   *   stick meets the ball. Its frame sits half the head's breadth over the
   *   ground, midway between heel and toe, with `+Y` out of the face along `+Z`
   *   and `+X` toward the toe. The contact is the head's length (`toeLength`)
   *   across and its breadth (`width`) deep.
   * - `grip`: the stick above the head, held by both hands. Its frame sits on the
   *   handle's axis midway between the head and the top, with `+X` up the stick
   *   and `+Y` toward `+Z`, the face's side. The hands close round the handle's
   *   diameter (`handleDiameter`), and any turn about it is the same grasp.
   */
  export type Affordance = "blade" | "grip";

  /**
   * The identifier, the measured weight and head, and any size stated in place of
   * its reference. The edges are half of the stick's depth and the back's flat is
   * half of its breadth, where the author states neither.
   */
  export type IParams = {
    location: IAutoMovieCompilerLocation;
    mass: number;
    toeLength: number;
  } & Pick<AutoMovieArchetypeStick.IMeasurements, "id" | Dimension>;
}
