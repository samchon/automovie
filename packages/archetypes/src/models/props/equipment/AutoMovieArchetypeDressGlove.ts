import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { DRESS_GLOVE_UNITS } from "../../../internal/dress-glove/DRESS_GLOVE_UNITS";
import { createDressGloveArchetype } from "../../../internal/dress-glove/createDressGloveArchetype";

/** Declares a five-fingered everyday glove. */
export namespace AutoMovieArchetypeDressGlove {
  /**
   * Declare one glove standing on its open cuff, fingers up `+Y`, palm toward
   * `+Z`, the thumb toward `+X` on a left glove and `-X` on a right one.
   *
   * Its fingers have no joints: they stay straight on a hand that bends.
   *
   * @param params The required kind and side, source location, optional scene
   *   ID and the authored dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeDressGlove.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDressGlove.Affordance,
    AutoMovieArchetypeDressGlove.Dimension
  > {
    return createDressGloveArchetype(params, seed);
  }

  /** The material of the glove. */
  export type Kind = "leather" | "knit" | "medical";

  /**
   * Places:
   *
   * - `wear`: the wrist inside the cuff, where a hand goes in upward.
   * - `cuffOpening`: the cuff's mouth.
   * - `cuffPull`: the palm side of the cuff's hem.
   * - `indexTipPull`, `middleTipPull`: the ends of two fingers.
   */
  export type Affordance =
    | "wear"
    | "cuffOpening"
    | "cuffPull"
    | "indexTipPull"
    | "middleTipPull";

  /**
   * Lengths in metres and `mass` in kilograms. `palmDepth` is the glove's outer
   * depth from the back of the hand to the palm, the same down to the cuff.
   */
  export type Dimension =
    | "handLength"
    | "palmWidth"
    | "palmDepth"
    | "cuffLength"
    | "thickness"
    | "mass";

  /** Kind, side, source location, optional scene ID and the dimensions. */
  export interface IParams extends Record<Dimension, number> {
    /** Selects the glove's material. */
    kind: Kind;

    /** The hand that wears it. */
    side: "left" | "right";

    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `dressGlove`. */
    id?: string;
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DRESS_GLOVE_UNITS;

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { leather: {}, knit: {}, medical: {} };

  /**
   * One authored layout of each kind on the same hand, for display and for
   * callers without a measured hand. No product was measured for it.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<Dimension, number>>>
  > = {
    leather: {
      handLength: 0.19,
      palmWidth: 0.09,
      palmDepth: 0.05,
      cuffLength: 0.05,
      thickness: 0.0015,
      mass: 0.06,
    },
    knit: {
      handLength: 0.19,
      palmWidth: 0.09,
      palmDepth: 0.05,
      cuffLength: 0.07,
      thickness: 0.002,
      mass: 0.035,
    },
    medical: {
      handLength: 0.19,
      palmWidth: 0.09,
      palmDepth: 0.05,
      cuffLength: 0.08,
      thickness: 0.0002,
      mass: 0.005,
    },
  };
}
