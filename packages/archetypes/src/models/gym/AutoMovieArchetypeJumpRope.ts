import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { JUMP_ROPE_BANDS } from "../../internal/training-apparatus/JUMP_ROPE_BANDS";
import { JUMP_ROPE_CABLES } from "../../internal/training-apparatus/JUMP_ROPE_CABLES";
import { JUMP_ROPE_CORD } from "../../internal/training-apparatus/JUMP_ROPE_CORD";
import { JUMP_ROPE_HANDLES } from "../../internal/training-apparatus/JUMP_ROPE_HANDLES";
import { JUMP_ROPE_UNITS } from "../../internal/training-apparatus/JUMP_ROPE_UNITS";
import { createJumpRopeArchetype } from "../../internal/training-apparatus/createJumpRopeArchetype";

/** Constructs the jump rope archetype from its recipe. */
export namespace AutoMovieArchetypeJumpRope {
  /**
   * A skipping rope: two handles joined by a cord, laid straight on the floor.
   *
   * It lies along `X` centred over the origin, a handle at each end and the
   * cord between them. `leftGrip` (at `+X`) and `rightGrip` (at `-X`) are the
   * handles, taken from above, each along `X`; the cord is rigid and straight
   * here, its swing the act's. A `swing` profile cuts a loop of the chosen
   * cord to the specified radial reach and keeps both handle axes fixed as
   * the loop revolves around them.
   *
   * @param params The cable, the handle and any dimension the author fixes.
   * @param seed Selects any omitted cable or handle model.
   * @returns A declaration retaining both stock and cut lengths.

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
  export const CORD: number = JUMP_ROPE_CORD;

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
   * The free dimensions, metres unless stated:
   *
   * - `length`: the cable's, between the handles.
   * - `handleLength`, `gripDiameter`: each handle's.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "handleLength" | "gripDiameter" | "mass" | "stock" | "separation" | "reach" | "halfSpan";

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
   * The parameters: the cable, the handle, and any free dimension fixed to a
   * value inside its band.
   */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    /** Weighed mass of both handles and the installed cable, kilograms. */
    mass: number;
    gripDiameter?: number;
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
