import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareKeyRingPart } from "../../../internal/hand-prop-parts/declareKeyRingPart";
import { KEY_RING_COLORS } from "../../../internal/key-ring/KEY_RING_COLORS";
import { KEY_RING_DRESS } from "../../../internal/key-ring/KEY_RING_DRESS";
import { KEY_RING_UNITS } from "../../../internal/key-ring/KEY_RING_UNITS";
import { SPLIT_RING } from "../../../internal/key-ring/SPLIT_RING";
import { createKeyRingArchetype } from "../../../internal/key-ring/createKeyRingArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a split ring of hanging keys. */
export namespace AutoMovieArchetypeKeyRing {
  /**
   * Declare a ring in the X and Y plane with `keyCount` keys hanging from it.
   *
   * Use `detail: "high"` to show the two turns of the split ring and the broken
   * edges of the keys.
   *
   * @param params Source location, optional scene ID, the number of keys and
   *   every dimension.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...own } = params;
    return dressModel(
      createKeyRingArchetype(own, seed),
      detail,
      KEY_RING_DRESS,
      () => [{ part: "ring", form: SPLIT_RING }],
    );
  }

  /**
   * The ring as a composable part, at the sizes of {@link REFERENCE} with four keys where
   * the author omits the count. Set `keyCount` to zero for the ring alone. Its only site
   * then is `ringLoop`, and it has no swing controls.
   *
   * It hangs from the ring's middle at the origin and has the places and controls of
   * {@link create}. The reference mass holds for the reference bunch, and any other weighs
   * by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareKeyRingPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the reference bunch, metres and degrees. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "keyStep" | "mass">, PartMeasure>>
    > {
    /** Colours of the built-in pieces, overriding only the named entries of {@link COLORS}. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The turn round the ring from one key to the next, degrees. */
    readonly keyStep?: number;

    /**
     * Number of keys on the ring. Zero leaves it empty. Omit for four keys.
     *
     * @type uint32
     * @minimum 0
     */
    readonly keyCount?: number;

    /** The blade's outline, as {@link IParams} explains it. */
    readonly blade?: readonly ICut[];

    /**
     * Another key for every place, with sites `bow` and `blade`. Its port `base` comes to
     * the edge that hangs on the wire, `+X` down the blade.
     */
    readonly key?: IAutoMoviePart | IAutoMoviePartUse;

    /** Mass of the whole bunch, kilograms. */
    readonly kg?: number;
  }

  /**
   * - `ringLoop`: the opening a finger or a hook passes through.
   * - `key0`, `key1`, …: each key's swing about the ring.
   * - `key0Bow`, `key1Bow`, …: the pinch on each key's head.
   * - `key0Blade`, `key1Blade`, …: each key's insertion tip, its `+Y` along
   *   the blade.
   */
  export type Affordance =
    | "ringLoop"
    | `key${number}`
    | `key${number}Bow`
    | `key${number}Blade`;

  /**
   * What the author measures, and sizes that follow by estimated shares where
   * they are left out, metres. Of a key: the bow's length along the key
   * (`bowLength`), its round corners (`cornerRadius`), its hole
   * (`holeDiameter`), the metal between the hole and the bow's end
   * (`holeSetback`), the blade's width (`bladeWidth`) and how far it runs into
   * the bow (`bladeRoot`). `play` is the room between a key and the wire it
   * hangs on.
   */
  export type Dimension =
    | AuthoredDimension
    | "bowLength"
    | "holeDiameter"
    | "holeSetback"
    | "bladeWidth"
    | "bladeRoot"
    | "cornerRadius"
    | "play";

  /**
   * Sizes in metres, the turn round the ring from one key to the next and a
   * key's swing either way in degrees, and the mass in kilograms. `keyLength`
   * runs from the bow's end to the blade's tip.
   *
   * Neighbouring keys keep clear of one another at rest and at either end of
   * their swings, so a wider swing needs a wider step. Nothing here makes a key
   * fall back or slide round the wire; a motion states where it hangs.
   */
  export type AuthoredDimension =
    | "ringDiameter"
    | "wireDiameter"
    | "keyLength"
    | "keyWidth"
    | "keyThickness"
    | "keyStep"
    | "swingTravel"
    | "mass";

  /** What of a key ring has a colour of its own. */
  export type Colored = keyof typeof KEY_RING_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = KEY_RING_COLORS;

  /** A corner of a key's blade. */
  export interface ICut {
    /** Its place along the blade from the bow, of the blade's length. */
    along: number;

    /** Its place across the blade from its middle, of the blade's width. */
    across: number;
  }

  /** Source location, optional scene ID, the key count and every dimension. */
  export interface IParams
    extends
      Record<AuthoredDimension, number>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    /**
     * Number of keys on the ring.
     *
     * @type uint32
     * @minimum 1
     */
    keyCount: number;
    /** The bow's length along the key; `keyWidth` when left out. */
    bowLength?: number;
    /** The bow's hole; 0.34 of `keyWidth` when left out. */
    holeDiameter?: number;
    /** From the bow's end to its hole; 0.08 of `keyWidth` when left out. */
    holeSetback?: number;
    /** The blade's width; 0.36 of `keyWidth` when left out. */
    bladeWidth?: number;
    /** How far the blade runs into the bow; 0.04 of `keyWidth` when left out. */
    bladeRoot?: number;
    /** Radius of the bow's corners; 0.35 of `keyWidth` when left out. */
    cornerRadius?: number;
    /** Room between key and wire; 0.05 of `wireDiameter` when left out. */
    play?: number;

    /**
     * The blade's outline, counterclockwise from the lower corner of its shoulder.
     * Left out, it is a pin-tumbler blade with five cuts.
     */
    blade?: readonly ICut[];

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    KEY_RING_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One bunch. Its sizes are estimates. */
  export const REFERENCE = {
    ringDiameter: 0.03,
    wireDiameter: 0.002,
    keyLength: 0.055,
    keyWidth: 0.022,
    keyThickness: 0.002,
    keyStep: 20,
    swingTravel: 60,
    mass: 0.04,
  } as const satisfies Readonly<Record<AuthoredDimension, number>>;
}
