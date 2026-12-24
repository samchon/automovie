import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { KEY_RING_UNITS } from "../../../internal/key-ring/KEY_RING_UNITS";
import { createKeyRingArchetype } from "../../../internal/key-ring/createKeyRingArchetype";

/** Declares a split ring of hanging keys. */
export namespace AutoMovieArchetypeKeyRing {
  /**
   * Declare a ring in the X and Y plane with `keyCount` keys hanging from it.
   *
   * @param params Source location, optional scene ID, the number of keys and
   *   every dimension.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createKeyRingArchetype(params, seed);
  }

  /**
   * - `ringLoop`: the opening a finger or a hook passes through.
   * - `keyBow`: the pinch on the first key's head.
   * - `keyBlade`: the first key's insertion tip, its `+Y` along the blade.
   * - `key0`, `key1`, …: each key's swing about the ring.
   */
  export type Affordance = "ringLoop" | "keyBow" | "keyBlade" | `key${number}`;

  /**
   * What the author measures, and four sizes of a key that follow its width by
   * authored shares where they are left out, metres: the bow's length along the
   * key (`bowLength`), its hole (`holeDiameter`), the metal between the hole and
   * the bow's end (`holeSetback`) and the blade's width (`bladeWidth`).
   */
  export type Dimension =
    | AuthoredDimension
    | "bowLength"
    | "holeDiameter"
    | "holeSetback"
    | "bladeWidth";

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

  /** Source location, optional scene ID, the key count and every dimension. */
  export interface IParams extends Record<AuthoredDimension, number> {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    /**
     * Number of keys on the ring.
     *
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
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    KEY_RING_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One authored bunch; not measured. */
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
