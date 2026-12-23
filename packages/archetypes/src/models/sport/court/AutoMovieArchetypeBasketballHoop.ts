import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createBasketballHoopArchetype } from "../../../internal/field-and-court/createBasketballHoopArchetype";
import type { AutoMovieArchetypeGoal } from "../field/AutoMovieArchetypeGoal";

/** Public operations for Auto Movie Archetype Basketball Hoop. */
export namespace AutoMovieArchetypeBasketballHoop {
  /**
   * A basketball hoop with a rim bar and backboard surface.
   *
   * The backboard faces +Z at the goal plane and the rim projects toward the
   * court. Mount the board on a wall or stand in the scene.
   *
   * @param params The optional identifier and dimensions fixed within their
   *   recorded bands.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeBasketballHoop.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBasketballHoop.Affordance,
    AutoMovieArchetypeGoal.Dimension
  > {
    return createBasketballHoopArchetype(params, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "bar"
    | "board"
    | "height"
    | "mass"
    | "offset"
    | "ring"
    | "thickness"
    | "width";

  /**
   * The affordance ids:
   *
   * - `board`: the backboard's front face, the plane `Z = 0`, centred across the
   *   board and halfway up it. Its `+Y` points out of the face along `+Z` and
   *   its `+X` along the model's `+X`; the contact is the board's `width`
   *   across and its height (`board`) deep.
   * - `rim`: the ring's front, the point farthest from the backboard, a bar a
   *   hand hangs from in a hook grip. Its frame sits on the metal's axis with
   *   `+X` along the tangent there and `+Y` along `+Z`, away from the board.
   *   The bar is one of the ring's 16 straight rods long, and the hand wraps
   *   the metal's diameter (`bar`).
   * - `rimLeft`, `rimRight`: two more places on the ring, `hold` degrees round
   *   from the front on `+X` and `-X`; a performer facing the board has
   *   `rimLeft` at the right hand. Each frame sits on the
   *   metal's axis with `+Y` out from the ring's centre and `+X` along the
   *   tangent, and each bar is a rod long, as `rim`.
   * - `rimOpening`: the ring's circular opening a ball scores through, its frame
   *   at the ring's centre on the metal's axis with `+Y` up and its radius the
   *   ring's inside radius.
   */
  export type Affordance =
    | "board"
    | "rim"
    | "rimLeft"
    | "rimRight"
    | "rimOpening";

  /** The identifier and overrides that apply to this profile. */
  export type IParams = {
    location: IAutoMovieCompilerLocation;
    mass: number;

    /**
     * How far round the ring from its front `rimLeft` and `rimRight` lie,
     * degrees; 45 when absent. The ring is sixteen straight rods, so a multiple of 22.5
     * takes one at its middle.
     */
    hold?: number;
  } & Pick<
    AutoMovieArchetypeGoal.IParams,
    | "id"
    | "width"
    | "board"
    | "thickness"
    | "height"
    | "ring"
    | "bar"
    | "offset"
    | "mass"
  >;
}
