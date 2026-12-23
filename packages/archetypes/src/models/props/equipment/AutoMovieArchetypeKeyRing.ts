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
   * What the author measures, and what the compiler reads from it: a key's
   * turn from the line that parts it from the next, `keyHalfStep`, what is left
   * of it to a right angle, `keyLean`, its inner end's distance from the ring's
   * centre, `keyRoot`, half the room that leaves between two keys, `keyRoom`,
   * and the part of it that a key's thickness takes, `keyEdge`.
   */
  export type Dimension =
    | AuthoredDimension
    | "keyHalfStep"
    | "keyLean"
    | "keyRoot"
    | "keyRoom"
    | "keyEdge";

  /**
   * Sizes in metres, the turn round the ring from one key to the next and a
   * key's swing either way in degrees, and the mass in kilograms.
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
    location: IAutoMovieCompilerLocation;
    id?: string;
    /**
     * Number of keys on the ring.
     *
     * @minimum 1
     */
    keyCount: number;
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
    keyStep: 12,
    swingTravel: 60,
    mass: 0.04,
  } as const satisfies Readonly<Record<AuthoredDimension, number>>;
}
