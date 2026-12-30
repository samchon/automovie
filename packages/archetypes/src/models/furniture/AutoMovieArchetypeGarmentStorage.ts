import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../internal/fixture-detail/FIXTURE_DETAILS";
import { CLOTHES_HANGER_BUILD } from "../../internal/garment-storage/CLOTHES_HANGER_BUILD";
import { GARMENT_STORAGE_BANDS } from "../../internal/garment-storage/GARMENT_STORAGE_BANDS";
import { GARMENT_STORAGE_COLORS } from "../../internal/garment-storage/GARMENT_STORAGE_COLORS";
import { GARMENT_STORAGE_REFERENCE } from "../../internal/garment-storage/GARMENT_STORAGE_REFERENCE";
import { GARMENT_STORAGE_UNITS } from "../../internal/garment-storage/GARMENT_STORAGE_UNITS";
import { createGarmentStorageArchetype } from "../../internal/garment-storage/createGarmentStorageArchetype";
import { declareGarmentStoragePart } from "../../internal/part-templates/furniture/declareGarmentStoragePart";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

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
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeGarmentStorage.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeGarmentStorage.Affordance,
    AutoMovieArchetypeGarmentStorage.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createGarmentStorageArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.rack,
    );
  }

  /**
   * Contact places of the garment storage kinds:
   *
   * - `hook`: the inside top of a clothes hanger's bent hook, facing down onto
   *   the rail it hangs from.
   * - `leftShoulder`, `rightShoulder`: the garment supports on a hanger's two sloping arms
   *   toward `+X` and `-X`, each a surface facing up and outward.
   * - `trouserBar`: the horizontal bar of a hanger, a round bar along `X`.
   * - `rail`: the top rail of a rack, a round bar along `X`.
   * - `leftPost`, `rightPost`: the two upright posts of a rack, round bars
   *   along `Y`.
   */
  export type Affordance =
    | "hook"
    | "leftShoulder"
    | "rightShoulder"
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

  /** What of garment storage has a colour of its own. */
  export type Colored = keyof typeof GARMENT_STORAGE_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = GARMENT_STORAGE_COLORS;

  /** How the arms of a hanger are shaped. */
  export interface IHangerBuild {
    /** The sections of an arm from the joint to its tip. */
    arm: readonly IArmSection[];

    /** Zero-based span whose upper face supports the garment, starting at the neck. */
    support: number;

    /** The flat of an arm's sides, the rest of which is cut round. */
    flat: IFlat;
  }

  /** One section of a hanger's arm. */
  export interface IArmSection {
    /** Its place on the way out to the tip, from 0 to 1. */
    out: number;

    /** How far the arm has fallen there, of its whole fall. */
    fall: number;

    /** What its height takes of the arm's height at the joint. */
    joint: number;

    /** What its height takes of the arm's height at the tip. */
    tip: number;
  }

  /** The flat of an arm's sides. */
  export interface IFlat {
    /** Of the upper and the lower side, of the arm's thickness. */
    across: number;

    /** Of the front and the back, of the arm's height. */
    up: number;
  }

  /** The build of a hanger whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IHangerBuild> = CLOTHES_HANGER_BUILD;

  /** Measurements of a clothes hanger. */
  export interface IClothesHangerParams extends AutoMovieArchetypeDetail.IOptions, Record<
    ClothesHangerDimension,
    number
  > {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Selects the shaped clothes hanger. */
    kind: "clothesHanger";

    /** How the arms are shaped, over {@link BUILD}. */
    build?: Partial<IHangerBuild>;

    /** Height of the arms at their joint, metres; 1.7 of `stock` by default. */
    shoulderStock?: number;

    /** Empty mass in kilograms. */
    mass: number;

    /** Scene object ID, defaulting to `garmentStorage`. */
    id?: string;
  }

  /** Measurements of a garment rack. */
  export interface IGarmentRackParams extends AutoMovieArchetypeDetail.IOptions, Record<
    GarmentRackDimension,
    number
  > {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Selects the freestanding garment rack. */
    kind: "garmentRack";

    /** Empty mass in kilograms. */
    mass: number;

    /** Scene object ID, defaulting to `garmentStorage`. */
    id?: string;
  }

  /** Source location, required kind and the measurements of that kind. */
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
   * One layout for each kind for display and for callers without a measured
   * product. Its sizes are estimates that an author can state over. Pass it, or
   * your own, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    clothesHanger: Readonly<Record<ClothesHangerDimension | "mass", number>>;
    garmentRack: Readonly<Record<GarmentRackDimension | "mass", number>>;
  }> = GARMENT_STORAGE_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** What a garment storage part is made to: any size over that of its kind in {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Default `clothesHanger`. */
    readonly kind?: Kind;

    /** Its mass, kilograms. */
    readonly mass?: number;

    /** What of a hanger's arms differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<Pick<IHangerBuild, "arm" | "support">>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a clothes hanger or a garment rack as a part whose ports and sites carry the names
   * of {@link Affordance}. The `base` port of a rack is on the floor under its middle, and that
   * of a hanger under its trouser bar.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareGarmentStoragePart(params);
  }
}
