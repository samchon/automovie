import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { PRAM_BANDS } from "../../../internal/vehicle-structures/PRAM_BANDS";
import { PRAM_UNITS } from "../../../internal/vehicle-structures/PRAM_UNITS";
import { PRAM_WHEEL } from "../../../internal/vehicle-structures/PRAM_WHEEL";
import { createPramArchetype } from "../../../internal/vehicle-structures/createPramArchetype";

/** Constructs the pram archetype from its recipe. */
export namespace AutoMovieArchetypePram {
  /**
   * A pram (a baby carriage): a bassinet on a four-wheeled chassis, pushed by a
   * bar at its back.
   *
   * @param params Source location, required bassinet/bar dimensions and any
   *   fixed banded dimension.
   * @param seed Draws within each free dimension's band.
   * @returns The pram model declaration.
   */
  export function create(
    params: AutoMovieArchetypePram.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePram.Affordance,
    AutoMovieArchetypePram.Dimension
  > {
    return createPramArchetype(params, seed);
  }

  /**
   * The wheels' radii, metres: the Bugaboo Fox 5's 8.5 in front and 12 in rear
   * wheels.
   */
  export const WHEEL: Readonly<IWheel> = PRAM_WHEEL;

  /** `handle` across the back push bar and `bassinet` on the interior floor. */
  export type Affordance = "handle" | "bassinet";

  /** Drawn Bugaboo Fox 5 dimensions. */
  export type DrawnDimension = "length" | "width" | "handleHeight" | "mass";

  /** Drawn dimensions plus authored bassinet and push-bar measurements. */
  export type Dimension =
    | DrawnDimension
    | "clearance"
    | "depth"
    | "floor"
    | "reach"
    | "grip";

  /** Each dimension's unit, which its band or limit shares. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PRAM_UNITS;

  /** Source location, required authored dimensions and optional overrides. */
  export interface IParams extends Partial<Record<DrawnDimension, number>> {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

    /** Bassinet underside clearance above rear wheel tops, metres. */
    clearance: number;

    /** Bassinet exterior height, metres. */
    depth: number;

    /** Bassinet interior floor height above its underside, metres. */
    floor: number;

    /** Push-bar reach behind the bassinet's rear wall, metres. */
    reach: number;

    /** Push-bar and rod diameter, metres. */
    grip: number;

    /** The model's id, unique in a scene; `pram` when absent. */
    id?: string;
  }

  /** The Bugaboo Fox 5 bands. */
  export const BANDS: Readonly<Record<DrawnDimension, IAutoMovieModelBand>> =
    PRAM_BANDS;

  /** The front and rear wheel radii, the shape of `WHEEL`. */
  export interface IWheel {
    /** Each front wheel's radius, metres. */
    front: number;

    /** Each rear wheel's radius, metres. */
    rear: number;
  }
}
