import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
} from "@automovie/interface";

import { FACE_MASK_UNITS } from "../../../internal/face-mask/FACE_MASK_UNITS";
import { createFaceMaskArchetype } from "../../../internal/face-mask/createFaceMaskArchetype";

/** Declares a surgical, cloth or respirator face mask with ear loops. */
export namespace AutoMovieArchetypeFaceMask {
  /**
   * Declare a mask whose inner face is the plane Z zero, chin edge at Y zero and
   * front toward `+Z`; the ear loops reach back toward `-Z`.
   *
   * @param params The required kind, source location, optional scene ID and
   *   the authored dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeFaceMask.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFaceMask.Affordance,
    AutoMovieArchetypeFaceMask.Dimension
  > {
    return createFaceMaskArchetype(params, seed);
  }

  /** The pleated surgical mask, the sewn cloth mask and the cupped respirator. */
  export type Kind = "pleatedSurgical" | "cloth" | "respirator";

  /**
   * Places of the mask:
   *
   * - `wear`: the middle of the inner face, seated over nose and mouth.
   * - `chinRestWear`: the top edge, where a mask pulled down lies under a chin.
   * - `earLoopLeft`, `earLoopRight`: the back of each loop, toward `+X`, `-X`.
   * - `noseBridge`: the wire a finger pinches at the top.
   * - `chinEdge`: the bottom edge a hand pulls.
   */
  export type Affordance =
    | "wear"
    | "chinRestWear"
    | "earLoopLeft"
    | "earLoopRight"
    | "noseBridge"
    | "chinEdge";

  /** Width, height, depth, thickness and loop reach in metres, mass in kg. */
  export type AuthoredDimension =
    | "width"
    | "height"
    | "depth"
    | "thickness"
    | "loopReach"
    | "mass";

  /**
   * The authored dimensions and what the compiler measures on a respirator's
   * cup.
   *
   * - `wireTurn`, `wireRest`: how far up from the rim and to each side of the
   *   middle the nose wire lies, and what that leaves of a right angle, degrees.
   * - `cheekWidth`: width between the roots of the ear loops, metres.
   * - `wireHeight`, `wireDepth`: twice the wire's height above the cup's middle
   *   and its distance from the face, metres.
   * - `wingWidth`, `wingHeight`: width between the wire's ends and twice their
   *   height above the cup's middle, metres.
   */
  export type Dimension =
    | AuthoredDimension
    | "wireTurn"
    | "wireRest"
    | "cheekWidth"
    | "wireHeight"
    | "wireDepth"
    | "wingWidth"
    | "wingHeight";

  /** Kind, source location, optional scene ID and the authored dimensions. */
  export interface IParams extends Record<AuthoredDimension, number> {
    /** Selects the form of the mask. */
    kind: Kind;

    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `faceMask`. */
    id?: string;

    /**
     * What was measured of the shell's layers together, the warp running from
     * cheek to cheek. Without it the shell is rigid. With it the shell is limp,
     * held by its ear loops and nose wire.
     */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    FACE_MASK_UNITS;

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { pleatedSurgical: {}, cloth: {}, respirator: {} };

  /**
   * One authored layout of each kind, for display and for callers without a
   * measured mask. No product was measured for it.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<AuthoredDimension, number>>>
  > = {
    pleatedSurgical: {
      width: 0.175,
      height: 0.095,
      depth: 0.03,
      thickness: 0.001,
      loopReach: 0.06,
      mass: 0.004,
    },
    cloth: {
      width: 0.19,
      height: 0.13,
      depth: 0.05,
      thickness: 0.002,
      loopReach: 0.06,
      mass: 0.012,
    },
    respirator: {
      width: 0.13,
      height: 0.14,
      depth: 0.055,
      thickness: 0.002,
      loopReach: 0.08,
      mass: 0.009,
    },
  };
}
