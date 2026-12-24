import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { JUMP_ROPE_BANDS } from "../../internal/training-apparatus/JUMP_ROPE_BANDS";
import { JUMP_ROPE_CABLES } from "../../internal/training-apparatus/JUMP_ROPE_CABLES";
import { JUMP_ROPE_HANDLES } from "../../internal/training-apparatus/JUMP_ROPE_HANDLES";
import { JUMP_ROPE_ROGUE } from "../../internal/training-apparatus/JUMP_ROPE_ROGUE";
import { JUMP_ROPE_UNITS } from "../../internal/training-apparatus/JUMP_ROPE_UNITS";
import { createJumpRopeArchetype } from "../../internal/training-apparatus/createJumpRopeArchetype";

/** A skipping rope, laid straight or opened into a loop that turns. */
export namespace AutoMovieArchetypeJumpRope {
  /**
   * Declares a rope of two handles and a cord along `X`, centred on the origin.
   *
   * Without `swing` the rigid cord lies straight on the floor. With it the cord
   * is a rigid loop cut from the chosen cable, which revolves about the axis the
   * two handles share.
   *
   * @param params The rope's mass, with the products to choose or the author's
   *   own lengths in their place.
   * @param seed Chooses a cable or handle that neither names nor states.
   */
  export function create(
    params: AutoMovieArchetypeJumpRope.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeJumpRope.Affordance,
    AutoMovieArchetypeJumpRope.Dimension
  > {
    return createJumpRopeArchetype(params, seed);
  }

  /** The cable's diameter, metres: Rogue's coated 3/32 in SR-1 cable. */
  export const CORD: number = JUMP_ROPE_ROGUE.cord;

  /**
   * The affordance ids:
   *
   * - `leftGrip`, `rightGrip`: the handles at `+X` and `-X`, taken from above.
   * - `ropeTurn`: with a `swing`, the crank the loop turns on about the handles'
   *   axis.
   * - `cordTop`: with a `swing`, the top of the loop, riding `ropeTurn`.
   */
  export type Affordance = "leftGrip" | "rightGrip" | "ropeTurn" | "cordTop";

  /**
   * The rope's dimensions, metres unless stated.
   *
   * - `length`: the cable cut between the handles.
   * - `stock`: the cable it is cut from.
   * - `cord`: the cable's diameter.
   * - `handleLength`, `gripDiameter`: each handle's.
   * - `separation`, `reach`: a swung loop's, as `ISwing` states them.
   * - `halfSpan`, `leg`: half that separation, and each straight side of the loop.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "handleLength"
    | "gripDiameter"
    | "cord"
    | "mass"
    | "stock"
    | "separation"
    | "reach"
    | "halfSpan"
    | "leg";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = JUMP_ROPE_UNITS;

  /** Rogue's cable lengths. */
  export type Cable = "10ft" | "11ft";

  /**
   * Each cable's length, metres, the nominal stock lengths are: Rogue's "cable of 120 in,
   * or 10 and 11 ft".
   */
  export const CABLES: Readonly<
    Record<Cable, Readonly<Partial<Record<Dimension, number>>>>
  > = JUMP_ROPE_CABLES;

  /** Rogue's SR-1 handles. */
  export type Handle = "SR-1" | "SR-1S" | "SR-1L";

  /**
   * Each handle's length, metres: Rogue's "handles of 5.25
   * (SR-1S), 6.75 (SR-1) and 7.5 in (SR-1L)".
   */
  export const HANDLES: Readonly<
    Record<Handle, Readonly<Partial<Record<Dimension, number>>>>
  > = JUMP_ROPE_HANDLES;

  /**
   * The parameters: the rope's mass, a named cable and handle or the author's own
   * lengths in their place, metres.
   */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    /** Weighed mass of both handles and the installed cable, kilograms. */
    mass: number;

    /** A handle's diameter; Rogue's 7/8 in when absent. */
    gripDiameter?: number;

    /** The cable's diameter; `CORD` when absent. */
    cord?: number;

    /** The whole cable's length, in place of a named `cable`. */
    stock?: number;

    /** A handle's length, in place of a named `handle`. */
    handleLength?: number;

    /** Rogue's cable; drawn from the seed when absent. */
    cable?: Cable;

    /** Rogue's handle; drawn from the seed when absent. */
    handle?: Handle;

    /** The model's id, unique in a scene; `jumpRope` when absent. */
    id?: string;

    /** Stage both handles on a shared rotating cable axis. */
    swing?: ISwing;
  }

  /** Dimensions of the swept cable's rest arch, metres. */
  export interface ISwing {
    /** Width between the cable outlets. Each handle continues outward. */
    separation: number;
    /** Radial distance from the handle axis to the middle of the cable. Omit for a semicircle. */
    reach?: number;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = JUMP_ROPE_BANDS;
}
