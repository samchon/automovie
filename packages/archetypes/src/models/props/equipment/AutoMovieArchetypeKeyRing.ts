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

  /** Sizes in metres and the mass in kilograms. */
  export type Dimension =
    | "ringDiameter"
    | "wireDiameter"
    | "keyLength"
    | "keyWidth"
    | "keyThickness"
    | "mass";

  /** Source location, optional scene ID, the key count and every dimension. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    /** Number of keys on the ring, one or more. */
    keyCount: number;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    KEY_RING_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One authored bunch in metres and kilograms; not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> & {
    readonly keyCount: number;
  } = {
    keyCount: 3,
    ringDiameter: 0.03,
    wireDiameter: 0.002,
    keyLength: 0.055,
    keyWidth: 0.022,
    keyThickness: 0.002,
    mass: 0.04,
  };
}
