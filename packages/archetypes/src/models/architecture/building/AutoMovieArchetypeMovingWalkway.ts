import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { MOVING_WALKWAY_BANDS } from "../../../internal/passenger-conveyance/MOVING_WALKWAY_BANDS";
import { MOVING_WALKWAY_UNITS } from "../../../internal/passenger-conveyance/MOVING_WALKWAY_UNITS";
import { beltMovingWalkwayArchetype } from "../../../internal/passenger-conveyance/beltMovingWalkwayArchetype";
import { createMovingWalkwayArchetype } from "../../../internal/passenger-conveyance/createMovingWalkwayArchetype";

/**
 * Creates a deterministic moving walkway fixture and exposes its construction
 * parameters.
 */
export namespace AutoMovieArchetypeMovingWalkway {
  /**
   * A horizontal moving walkway (autowalk): a level pallet band between two
   * combs, flush with the landings at `y = 0`.
   *
   * The entry comb lies across `x` at `z = 0` and the band runs toward `+Z` to
   * the exit comb at `z = length`. The model draws the fixed structure: the
   * landing plates, the band's coarse top surface and the two handrails. The
   * pallet band that moves along `Z` is a separate rigid model,
   * `AutoMovieArchetypeMovingWalkway.belt`, and `moving` clears its place in this
   * one.
   *
   * @param params Fixed dimensions.
   * @param seed The seed for any unfixed dimension.
   * @returns The model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeMovingWalkway.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMovingWalkway.Affordance,
    AutoMovieArchetypeMovingWalkway.Dimension
  > {
    return createMovingWalkwayArchetype(params, seed);
  }

  /**
   * The affordance ids. The band runs from the entry comb at `Z = 0` to the
   * exit comb at `Z = length`, all flush at `y = 0`, and every surface is an
   * unrotated frame with `+Y` up, the band's `width` across:
   *
   * - `entryLanding`: the fixed plate before the entry comb, the landing depth along `-Z`,
   *   where a rider waits and steps on.
   * - `exitLanding`: the fixed plate past the exit comb, the landing depth along `+Z`,
   *   where a rider steps off.
   * - `band`: the pallet band's top between the combs at its middle, the band's
   *   `length` deep, where a rider stands or walks while carried.
   * - `leftHandrail`, `rightHandrail`: the handrails on `+X` and `-X`, the
   *   `railOffset` outside the band's edges at the `handrail` height. Each
   *   is a handle the band's `length` long that a hand grips in a power grip
   *   round its specified diameter, framed at the middle with `+Y` up and `+X` along `+Z`;
   *   any turn about it is the same grasp.
   */
  export type Affordance =
    | "entryLanding"
    | "exitLanding"
    | "band"
    | "leftHandrail"
    | "rightHandrail";

  /**
   * Length and pallet width and handrail height in metres, and mass in
   * kilograms.
   */
  export type Dimension = "length" | "width" | "handrail" | "mass";

  /** The moving band's width and length in metres and mass in kilograms. */
  export type BeltDimension = "width" | "length" | "mass";

  /** The dimensions the author states; a seed draws the rest from their bands. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Source of the builder call. */
    location: IAutoMovieCompilerLocation;

    /** Installed mass in kilograms. */
    mass: number;

    /** Plate thickness, landing depth and rail geometry in metres. */
    plate: number;
    landing: number;
    railOffset: number;
    railDiameter: number;

    /**
     * Whether the band is a model of its own, the `belt`. The fixed structure's
     * slab then lies under it instead of in its place. Absent, it stands for it.
     */
    moving?: boolean;

    /** The scene's model identifier, `movingWalkway` when omitted. */
    id?: string;
  }

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MOVING_WALKWAY_UNITS;

  /** The dimensions' bands. */
  export const BANDS: Readonly<Record<Exclude<Dimension, "mass">, IAutoMovieModelBand>> =
    MOVING_WALKWAY_BANDS;

  /**
   * The moving pallet band as its own rigid model, the size of the walkway's
   * band, whose `band` surface lies at the same local point as the walkway's,
   * so at rest the two coincide.
   *
   * @param params Fixed pallet geometry with the mass of the moving band alone.
   */
  export function belt(
    params: IBelt,
  ): IAutoMovieModelDeclaration<"band", BeltDimension> {
    return beltMovingWalkwayArchetype(params);
  }

  /** Fixed band geometry shared with the walkway, with its own mass and id. */
  export interface IBelt extends Pick<
    IParams,
    "location" | "id" | "mass" | "plate"
  > {
    width: number;
    length: number;
  }
}
