import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { GARMENT_STORAGE_BANDS } from "../../internal/garment-storage/GARMENT_STORAGE_BANDS";
import { GARMENT_STORAGE_REFERENCE } from "../../internal/garment-storage/GARMENT_STORAGE_REFERENCE";
import { GARMENT_STORAGE_UNITS } from "../../internal/garment-storage/GARMENT_STORAGE_UNITS";
import { createGarmentStorageArchetype } from "../../internal/garment-storage/createGarmentStorageArchetype";

/** Declares a clothes hanger or a freestanding garment rack. */
export namespace AutoMovieArchetypeGarmentStorage {
  /**
   * Declare a clothes hanger or a garment rack in its rest pose.
   *
   * A clothes hanger stands upright over the origin with its trouser bar along
   * `X` at height zero and its hook above the shoulders; the curl opens toward
   * `-X`. A garment rack stands on two feet with its rail along `X` between two
   * upright posts.
   *
   * @param params Source location, required `kind`, optional scene ID and the
   *   authored measurements of that kind.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeGarmentStorage.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeGarmentStorage.Affordance,
    AutoMovieArchetypeGarmentStorage.Dimension
  > {
    return createGarmentStorageArchetype(params, seed);
  }

  /**
   * Contact places of the garment storage kinds:
   *
   * - `hook`: the inside top of a clothes hanger's bent hook, facing down onto
   *   the rail it hangs from.
   * - `shoulderLeft`, `shoulderRight`: the middle of a hanger's two sloping arms
   *   toward `+X` and `-X`, each a surface facing up and outward.
   * - `trouserBar`: the horizontal bar of a hanger, a round bar along `X`.
   * - `rail`: the top rail of a rack, a round bar along `X`.
   * - `leftPost`, `rightPost`: the two upright posts of a rack, round bars
   *   along `Y`.
   */
  export type Affordance =
    | "hook"
    | "shoulderLeft"
    | "shoulderRight"
    | "trouserBar"
    | "rail"
    | "leftPost"
    | "rightPost";

  /**
   * Measurements of a clothes hanger, in metres: the arms' span `width`, the
   * overall `height`, the arms' depth `thickness` along Z, the `stock` of the
   * arm tips and trouser bar, the hook's height above the arms' joint, and its
   * wire diameter and curl radius.
   */
  export type ClothesHangerDimension =
    | "width"
    | "height"
    | "thickness"
    | "stock"
    | "hookHeight"
    | "hookWire"
    | "hookRadius";

  /**
   * Measurements of a garment rack, in metres: outer `width` and overall
   * `height`, the foot `depth` along Z, the post and rail diameters, and the
   * lower rail's height above the floor.
   */
  export type GarmentRackDimension =
    | "width"
    | "height"
    | "depth"
    | "postDiameter"
    | "railDiameter"
    | "lowerRailHeight";

  /**
   * Every measurement of both kinds, plus empty `mass` in kilograms and the
   * height of a hanger's arms at their joint, `shoulderStock`.
   */
  export type Dimension =
    | ClothesHangerDimension
    | GarmentRackDimension
    | "shoulderStock"
    | "mass";

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    GARMENT_STORAGE_UNITS;

  /** Authored layout of a clothes hanger. */
  export interface IClothesHangerParams extends Record<
    ClothesHangerDimension,
    number
  > {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Selects the shaped clothes hanger. */
    kind: "clothesHanger";
    /** Height of the arms at their joint, metres; 1.7 of `stock` by default. */
    shoulderStock?: number;

    /** Empty mass in kilograms. */
    mass: number;

    /** Scene object ID, defaulting to `garmentStorage`. */
    id?: string;
  }

  /** Authored layout of a garment rack. */
  export interface IGarmentRackParams extends Record<
    GarmentRackDimension,
    number
  > {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Selects the freestanding garment rack. */
    kind: "garmentRack";

    /** Empty mass in kilograms. */
    mass: number;

    /** Scene object ID, defaulting to `garmentStorage`. */
    id?: string;
  }

  /** Source location, required kind and the authored layout of that kind. */
  export type IParams = IClothesHangerParams | IGarmentRackParams;

  /**
   * The kinds of garment storage:
   *
   * - `clothesHanger`: a shaped clothes hanger.
   * - `garmentRack`: a freestanding garment rack.
   */
  export type Kind = "clothesHanger" | "garmentRack";

  /** Lists the kind values accepted by `create`. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    clothesHanger: true,
    garmentRack: true,
  });

  /** No kind has a sourced sampling range. */
  export const BANDS: Readonly<{
    clothesHanger: Readonly<Partial<Record<ClothesHangerDimension, IAutoMovieModelBand>>>;
    garmentRack: Readonly<Partial<Record<GarmentRackDimension, IAutoMovieModelBand>>>;
  }> = GARMENT_STORAGE_BANDS;

  /**
   * One authored layout for each kind for display and for callers without a
   * measured product. No product was measured for it. Pass it, or your own, to
   * {@link create}.
   */
  export const REFERENCE: Readonly<{
    clothesHanger: Readonly<Record<ClothesHangerDimension | "mass", number>>;
    garmentRack: Readonly<Record<GarmentRackDimension | "mass", number>>;
  }> = GARMENT_STORAGE_REFERENCE;
}
