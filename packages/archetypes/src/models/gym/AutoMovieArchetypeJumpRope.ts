import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareJumpRopePart } from "../../internal/gym-parts/declareJumpRopePart";
import { JUMP_ROPE_CABLES } from "../../internal/training-apparatus/JUMP_ROPE_CABLES";
import { JUMP_ROPE_HANDLES } from "../../internal/training-apparatus/JUMP_ROPE_HANDLES";
import { JUMP_ROPE_UNITS } from "../../internal/training-apparatus/JUMP_ROPE_UNITS";
import { TRAINING_COLORS } from "../../internal/training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../../internal/training-apparatus/TRAINING_DRESSES";
import { createJumpRopeArchetype } from "../../internal/training-apparatus/createJumpRopeArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A skipping rope, laid straight or opened into a loop that turns. */
export namespace AutoMovieArchetypeJumpRope {
  /**
   * Declares a rope of two handles and a cord along `X`, centred on the origin.
   *
   * Without `swing` the rigid cord lies straight on the floor. With it the cord
   * is a rigid loop cut from the chosen cable, which revolves about the axis the
   * two handles share.
   *
   * Use `detail: "high"` for grooved grips with rounded ends.
   *
   * @param params The rope's mass, with the products to choose or the author's
   *   own lengths in their place.
   * @param seed Chooses a cable or a handle that is not named.
   */
  export function create(
    params: AutoMovieArchetypeJumpRope.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeJumpRope.Affordance,
    AutoMovieArchetypeJumpRope.Dimension
  > {
    const { detail, ...rope } = params;
    return dressModel(
      createJumpRopeArchetype(rope, seed),
      detail,
      TRAINING_DRESSES.jumpRope,
    );
  }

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
  export type Cable = keyof typeof JUMP_ROPE_CABLES;

  /**
   * Each cable's length, metres, the nominal stock lengths are: Rogue's "cable of 120 in,
   * or 10 and 11 ft".
   */
  export const CABLES: Readonly<
    Record<Cable, Readonly<Partial<Record<Dimension, number>>>>
  > = JUMP_ROPE_CABLES;

  /** Rogue's SR-1 handles. */
  export type Handle = keyof typeof JUMP_ROPE_HANDLES;

  /**
   * Each handle's length, metres: Rogue's "handles of 5.25
   * (SR-1S), 6.75 (SR-1) and 7.5 in (SR-1L)".
   */
  export const HANDLES: Readonly<
    Record<Handle, Readonly<Partial<Record<Dimension, number>>>>
  > = JUMP_ROPE_HANDLES;

  /**
   * The parts that have a color of their own:
   *
   * - `cord`, `handles`: each its own.
   */
  export type Colored = "cord" | "handles";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TRAINING_COLORS.jumpRope;

  /**
   * The parameters: the rope's mass, a named cable and handle or the author's own
   * lengths in their place, metres.
   */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** Weighed mass of both handles and the installed cable, kilograms. */
    mass: number;

    /** A handle's diameter; Rogue's 7/8 in when absent. */
    gripDiameter?: number;

    /** The cable's diameter; Rogue's coated 3/32 in when absent. */
    cord?: number;

    /** The whole cable's length, stated with a `specimen` cable. */
    stock?: number;

    /** A handle's length, stated with a `specimen` handle. */
    handleLength?: number;

    /** Rogue's cable, or a `specimen` of its author's `stock`; drawn from the seed when absent. */
    cable?: Cable | "specimen";

    /** Rogue's handle, or a `specimen` of its author's `handleLength`; drawn from the seed when absent. */
    handle?: Handle | "specimen";

    /** The model's id, unique in a scene; `jumpRope` when absent. */
    id?: string;

    /** Stage both handles on a shared rotating cable axis. */
    swing?: ISwing;

    /** Measured mechanical properties of the cable; rigid when absent. */
    matter?: IAutoMovieModelLine.IMatter;
  }

  /** Dimensions of the swept cable's rest arch, metres. */
  export interface ISwing {
    /** Width between the cable outlets. Each handle continues outward. */
    separation: number;
    /** Radial distance from the handle axis to the middle of the cable. Omit for a semicircle. */
    reach?: number;
  }

  /** Every size is stated or a named product's, so no dimension has a band. */
  export const BANDS = {} as const;

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    cable: kindsOf<Cable>({
      "10ft": true,
      "11ft": true,
    }),
    handle: kindsOf<Handle>({
      "SR-1": true,
      "SR-1S": true,
      "SR-1L": true,
    }),
  } as const;

  /** Reference mass in kilograms. */
  export const REFERENCE = { mass: 0.15 } as const;

  /** A jump rope as one part, metres and kilograms. */
  export interface IPartParams {
    readonly massKg?: PartMeasure;
    readonly gripDiameter?: PartMeasure;
    readonly cord?: PartMeasure;
    readonly stock?: PartMeasure;
    readonly handleLength?: PartMeasure;
    readonly cable?: Cable | "specimen";
    readonly handle?: Handle | "specimen";
    readonly swing?: Readonly<{
      readonly separation: PartMeasure;
      readonly reach?: PartMeasure;
    }>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a skipping rope as one part along `X`, straight or opened into a swinging loop.
   *
   * Exposes `leftGrip`, `rightGrip`, and with `swing` also `ropeTurn` and `cordTop`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareJumpRopePart(params);
  }
}
