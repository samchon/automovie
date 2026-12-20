import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createPotteryWheelArchetype } from "../../../internal/handheld-accessories/createPotteryWheelArchetype";

/** Public operations for Auto Movie Archetype Pottery Wheel. */
export namespace AutoMovieArchetypePotteryWheel {
  /**
   * A potter's wheel: a wheel head turning on a stand, with a form of clay
   * thrown on it whose wall rises as the hands draw it up.
   *
   * The wheel stands on the floor at the origin, its head's axis along `+Y`.
   * `head` is the head's articulation, a crank that turns without limit, so an
   * act spins it. The clay is centred on the head: a lump and a wall of `clay`
   * radius whose top stands `start` above the head and rises by up to `rise` on
   * the `raise` slider as it is drawn up. Clay is round about the head's axis,
   * so every point of its wall at one height is the same contact in the turning
   * head's frame: `outside` is the wall's outer face at its top, facing `+Z`,
   * `inside` its inner face, facing `-Z`, both riding the rise.
   *
   * @param params Source location and optional scene id.
   * @returns The wheel declaration and its contacts, metres.
   */
  export function create(
    params: AutoMovieArchetypePotteryWheel.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePotteryWheel.Affordance,
    AutoMovieArchetypePotteryWheel.Dimension
  > {
    return createPotteryWheelArchetype(params);
  }

  /**
   * The affordance ids. The wheel stands on the floor with its head's axis
   * along `+Y`, the clay centred on the head:
   *
   * - `head`: the wheel head's articulation at the centre of its top, 0.45 m up,
   *   a crank that turns without limit about the vertical, so an act spins it
   *   with the clay.
   * - `raise`: the clay wall's rise, a slider at the wall's top on the axis, 8 cm
   *   above the head, whose travel lifts the wall by up to 0.1 m along `+Y` as
   *   the hands draw it up.
   * - `outside`: the wall's outer face at its top, 6 cm out along `+Z`, a socket
   *   the outer hand presses, its `+Y` pointing out along `+Z`. It rides
   *   `raise`.
   * - `inside`: the wall's inner face at its top, 8 mm inside the outer face, a
   *   socket the inner fingers press, its `+Y` pointing in along `-Z`. It rides
   *   `raise`.
   *
   * The clay is round about the axis, so the outer and inner faces at one
   * height are the same contacts however far the head has turned.
   */
  export type Affordance = "head" | "raise" | "outside" | "inside";

  /** The head's height, the clay's radius, the rise and the mass. */
  export type Dimension = "height" | "clay" | "rise" | "mass";

  /** Source location and scene id. */
  export interface IParams {
    /** Authoring source location. */
    location: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `potteryWheel` when absent. */
    id?: string;
  }

  /** The wheel's size, metres and kilograms. */
  export interface ISize {
    /** The height of the head's top above the floor, metres. */
    height: number;

    /** The wheel head's diameter, metres. */
    head: number;

    /** The clay wall's outer radius about the head's axis, metres. */
    clay: number;

    /** The clay wall's thickness, metres. */
    wall: number;

    /** The height of the wall's top above the head at rest, metres. */
    start: number;

    /** The farthest the wall rises as it is drawn up, metres. */
    rise: number;

    /** The wheel's mass, kilograms. */
    mass: number;
  }
}
