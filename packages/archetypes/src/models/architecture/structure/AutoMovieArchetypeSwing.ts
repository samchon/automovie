import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit } from "@automovie/interface";

import { SWING_UNITS } from "../../../internal/mounted-fixtures/SWING_UNITS";
import { createSwingArchetype } from "../../../internal/mounted-fixtures/createSwingArchetype";
import { declareSwingSeat } from "../../../internal/mounted-fixtures/declareSwingSeat";

/** Constructs the swing archetype from its recipe. */
export namespace AutoMovieArchetypeSwing {
  /**
   * A playground swing: a crossbeam on two posts and a seat hung on two chains
   * from the beam's pivot axis.
   *
   * The pivot axis runs along `x` at `y = pivot`, `z = 0`, above the ground at
   * `y = 0`; the seat hangs below it and swings in the `y`-`z` plane. This
   * model draws the fixed frame. The seat with its chains is a separate rigid
   * model, `AutoMovieArchetypeSwing.seat`, whose origin is the pivot, so a
   * rotation of its frame about the pivot axis swings it.
   *
   * @param params Fixed dimensions.
   * @returns The fixed frame declaration.
   */
  export function create(
    params: AutoMovieArchetypeSwing.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSwing.Affordance,
    AutoMovieArchetypeSwing.Dimension
  > {
    return createSwingArchetype(params);
  }

  /* The swing's dimensions and its hanging seat. */
  /**
   * The frame's affordance id `ground`: the ground under the beam, an unrotated
   * surface frame at the origin with `+Y` up, where a rider stands, pushes off
   * and lands. It spans the posts along `X`, the seat's width plus both side allowances, and
   * twice the `pivot` height along `Z`, the seat's swing.
   */
  export type Affordance = "ground";

  /**
   * Beam height, seat clearance, seat width and depth and the chain grips'
   * height above the seat in metres, and frame mass in kilograms.
   */
  export type Dimension =
    | "pivot"
    | "clearance"
    | "seatWidth"
    | "seatDepth"
    | "grip"
    | "mass";

  /**
   * The hanging seat's affordance ids, in the seat's own frame, whose origin is
   * the pivot:
   *
   * - `seat`: the sitting surface, `length` below the pivot, an unrotated seat
   *   frame at its front edge on `+Z`, `seatWidth` wide and `seatDepth` deep.
   * - `leftChain`, `rightChain`: where the seated rider holds the chains on `+X`
   *   and `-X`, the swing's `grip` above the seat. Each is a handle a
   *   hand grips in a power grip round the chain, with `+X` up the chain and
   *   `+Y` along `-Z`; any turn about it is the same grasp.
   */
  export type SeatAffordance = "seat" | "leftChain" | "rightChain";

  /** Dimensions of the seat assembly, including the derived suspension length. */
  export type SeatDimension = "pivot" | "clearance" | "length" | "width" | "depth" | "mass" | "grip" | "gripLength" | "thickness" | "chainDiameter";

  /** The installation and its separate moving assembly, metres and kilograms. */
  export interface IParams extends Readonly<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    /** Distance from each seat edge to the corresponding post centre. */
    sideAllowance: number;
    postDiameter: number;
    beamDiameter: number;
    seatMass: number;
    thickness: number;
    chainDiameter: number;
    gripLength: number;
  }

  /** Units of the installed frame. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = SWING_UNITS;

  /** The moving assembly at rest, relative to the frame's pivot. */
  export function seat(
    params: IParams,
  ): IAutoMovieModelDeclaration<SeatAffordance, SeatDimension> {
    return declareSwingSeat(params);
  }
}
