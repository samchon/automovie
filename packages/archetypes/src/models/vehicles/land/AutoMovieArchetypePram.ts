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

  /**
   * Places and controls:
   *
   * - `handle`: across the back push bar.
   * - `bassinet`: the bed on the interior floor.
   * - `axleStep`: the top of the rear axle left of its middle, which a foot
   *   holds down to tip the pram back.
   * - `frontLeftSpin`, `frontRightSpin`, `backLeftSpin`, `backRightSpin`: the
   *   wheels, `+Y` toward the pram's left, a positive travel rolling forward.
   * - `brake`, with `brake` figures only: the pedal's hinge on the rear axle,
   *   whose travel presses the pedal down. It moves the pedal alone and holds
   *   no wheel.
   * - `brakePedal`, with `brake` figures only: the pedal's top, for the toe.
   */
  export type Affordance =
    | "handle"
    | "bassinet"
    | "axleStep"
    | "frontLeftSpin"
    | "frontRightSpin"
    | "backLeftSpin"
    | "backRightSpin"
    | "brake"
    | "brakePedal";

  /**
   * The Bugaboo Fox 5's own dimensions, metres and `mass` in kilograms:
   *
   * - `length`: from the push bar's back to the front wheels' front.
   * - `width`: over the wheels' outer faces.
   * - `handleHeight`: the push bar's middle above the ground.
   * - `frontWheelDiameter`, `rearWheelDiameter`: the wheels with their tyres.
   */
  export type DrawnDimension =
    | "length"
    | "width"
    | "handleHeight"
    | "frontWheelDiameter"
    | "rearWheelDiameter"
    | "mass";

  /**
   * Where those dimensions come from: the `published` product, or the author's
   * own `specimen`, which states every one of them.
   */
  export type Size = "published" | "specimen";

  /** Drawn dimensions plus authored bassinet, wheel and push-bar measurements. */
  export type Dimension =
    | DrawnDimension
    | "clearance"
    | "depth"
    | "floor"
    | "reach"
    | "grip"
    | "wheelWidth";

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

    /** A wheel's thickness with its tyre, metres; an authored 0.03 when absent. */
    wheelWidth?: number;

    /** Whose sizes the pram has; the `published` product's when absent. */
    size?: Size;

    /** The parking brake's pedal on the rear axle; none when absent. */
    brake?: IBrake;

    /** The model's id, unique in a scene; `pram` when absent. */
    id?: string;
  }

  /** The brake pedal's figures. */
  export interface IBrake {
    /**
     * How far the pedal turns down when set, degrees.
     *
     * @exclusiveMinimum 0
     */
    travel: number;

    /**
     * How far the pedal reaches back from the axle, metres.
     *
     * @exclusiveMinimum 0
     */
    pedalLength: number;

    /**
     * The pedal's width along the axle, metres.
     *
     * @exclusiveMinimum 0
     */
    pedalWidth: number;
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
