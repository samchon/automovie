import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { TabletopStackContact } from "../../../internal/handheld-accessories/TabletopStackContact";
import { createDieArchetype } from "../../../internal/handheld-accessories/createDieArchetype";

/** Constructs a plain plastic die cube with upper pinch and stacking sockets. */
export namespace AutoMovieArchetypeDie {
  /**
   * Build a six-sided plastic die resting on its lower face at Y zero.
   *
   * The cube spans 0.016 metres on each axis. Its full side sets the grip
   * aperture at the upper face.
   *
   * @param params Location, mass and optional scene ID.
   * @returns The unmarked cube with its upper pinch and two stacking sockets.
   */
  export function create(
    params: AutoMovieArchetypeDie.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDie.Affordance,
    AutoMovieArchetypeDie.Dimension
  > {
    return createDieArchetype(params);
  }

  /**
   * The affordance ids. The die rests on one face at the origin:
   *
   * - `grip`: the centre of the upper face, a handle the fingertips pinch in a
   *   precision grip across the cube's side, its `+Y` up; any turn about it is
   *   the same grasp.
   * - `base`: the resting face's centre at the origin, an unrotated socket set
   *   down on a table or on another die's `top`.
   * - `top`: the upper face's centre, one side up, an unrotated socket another
   *   die stacks on.
   */
  export type Affordance = TabletopStackContact;

  /** Cube side in metres and authored whole mass in kilograms. */
  export type Dimension = "side" | "mass";

  /** Measurement and provenance of the fixed-size die. */
  export interface IParams {
    readonly location: IAutoMovieCompilerLocation;
    /** Mass of this die in kilograms. */
    readonly mass: number;
    /** Scene object ID, defaulting to `die`. */
    id?: string;
  }
}
