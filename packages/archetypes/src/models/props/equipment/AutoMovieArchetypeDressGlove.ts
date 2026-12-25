import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { DRESS_GLOVE_BUILD } from "../../../internal/dress-glove/DRESS_GLOVE_BUILD";
import { DRESS_GLOVE_COLORS } from "../../../internal/dress-glove/DRESS_GLOVE_COLORS";
import { DRESS_GLOVE_UNITS } from "../../../internal/dress-glove/DRESS_GLOVE_UNITS";
import { createDressGloveArchetype } from "../../../internal/dress-glove/createDressGloveArchetype";

/** Declares a five-fingered everyday glove. */
export namespace AutoMovieArchetypeDressGlove {
  /**
   * Declare one glove standing on its open cuff, fingers up `+Y`, palm toward
   * `+Z`, the thumb toward `-X` on a left glove and `+X` on a right one.
   *
   * Its fingers bend at the hand's joints, each round like a knuckle, and stay
   * stiff between them.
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
   * - `cuffMouth`: the cuff's mouth.
   * - `cuffPull`: the palm side of the cuff's hem.
   * - `indexTipPull`, `middleTipPull`: the ends of two fingers.
   * - `digit1Knuckle` to `digit5End`: the bends of the thumb, `digit1`, and of the
   *   index to the little finger, toward the palm. The thumb has no `Middle`.
   */
  export type Affordance =
    | "wear"
    | "cuffMouth"
    | "cuffPull"
    | "indexTipPull"
    | "middleTipPull"
    | `digit${1 | 2 | 3 | 4 | 5}${"Knuckle" | "End"}`
    | `digit${2 | 3 | 4 | 5}Middle`;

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
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `dressGlove`. */
    id?: string;

    /** The glove's color, as `#rrggbb`; that of {@link COLORS} when absent. */
    color?: string;

    /** What the glove is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;
  }

  /** The authored color of each kind. */
  export const COLORS: Readonly<Record<Kind, string>> = DRESS_GLOVE_COLORS;

  /** The hand a glove is cut for. Each finger is a quarter of the palm wide. */
  export interface IBuild {
    /** How much shorter each finger is than half the hand. */
    short: IShort;

    /** A finger's three lengths from its root, of its whole length. */
    phalanges: readonly [number, number, number];

    /** How far each of them bends toward the palm, degrees. */
    curl: readonly [number, number, number];

    /** The thumb. */
    thumb: IThumb;
  }

  /** How much shorter each finger is than half the hand, in halves of its width. */
  export interface IShort {
    index: number;
    middle: number;
    ring: number;
    little: number;
  }

  /** The thumb of a glove. */
  export interface IThumb {
    /** How far above the wrist it leaves the palm's edge, of the hand's length. */
    root: number;

    /** Degrees it stands out from the fingers. */
    angle: number;

    /** Its length, of the hand's. */
    length: number;

    /** The place of its joint, of its length. */
    joint: number;

    /** How far it bends at its root and at its joint, degrees. */
    curl: readonly [number, number];
  }

  /** The build of a glove whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = DRESS_GLOVE_BUILD;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DRESS_GLOVE_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { leather: {}, knit: {}, medical: {} };

  /**
   * One layout of each kind on the same hand, for display and for callers
   * without a measured hand. Its sizes are estimates that an author can state
   * over.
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

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      leather: true,
      knit: true,
      medical: true,
    }),
  } as const;
}
