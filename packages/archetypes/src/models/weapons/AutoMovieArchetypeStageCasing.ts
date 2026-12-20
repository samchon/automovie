import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createStageCasingArchetype } from "../../internal/stage-prop-geometry/createStageCasingArchetype";

/** Public operations for Auto Movie Archetype Stage Casing. */
export namespace AutoMovieArchetypeStageCasing {
  /**
   * An inert spent rifle casing for the screen.
   *
   * The case stands along `+Y` from its rim at the origin to its open mouth.
   * The `grip` is a precision pinch across the body and the `mouth` the open
   * end, facing `+Y`. It is brass-coloured exterior geometry with no primer,
   * powder or projectile.
   *
   * @param params The optional scene id.
   * @returns The inert casing and its contact frames, metres.
   */
  export function create(
    params: AutoMovieArchetypeStageCasing.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageCasing.Affordance,
    AutoMovieArchetypeStageCasing.Dimension
  > {
    return createStageCasingArchetype(params);
  }

  /**
   * The affordance ids. The case stands along `+Y` from its rim at the origin:
   *
   * - `grip`: the body above the rim, a handle the fingertips pinch in a
   *   precision grip across the case's base diameter, framed at the body's
   *   middle with `+X` up the case and `+Y` along `+Z`; any turn about it is
   *   the same grasp.
   * - `mouth`: the open neck at the case's `length`, an unrotated socket facing
   *   up.
   */
  export type Affordance = "grip" | "mouth";

  /** The case length, the rim diameter and the mass. */
  export type Dimension = "length" | "diameter" | "mass";

  /** The scene id. */
  export interface IParams {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `stageCasing` when absent. */
    id?: string;
  }

  /** The case figures, metres and kilograms. */
  export interface ICase {
    /** The case's length from the rim to the mouth, metres, as measured. */
    length: number;

    /** The body's diameter at the base, read. */
    base: number;

    /** The rim's diameter, read. */
    rim: number;

    /** The neck's outer diameter, read. */
    neck: number;

    /** The neck's length, estimated. */
    neckLength: number;

    /** The empty case's mass, estimated. */
    mass: number;
  }
}
