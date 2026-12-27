import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { declareStoragePart } from "../../internal/part-templates/furniture/declareStoragePart";
import type { STORAGE_MODELS } from "../../internal/storage-mechanisms/STORAGE_MODELS";
import { createDrawerUnitArchetype } from "../../internal/storage-mechanisms/createDrawerUnitArchetype";
import { type AutoMovieArchetypeStorage } from "./AutoMovieArchetypeStorage";

/** Constructs chests and filing cabinets with separately sliding drawers. */
export namespace AutoMovieArchetypeDrawerUnit {
  /**
   * Build a chest of drawers or a filing cabinet.
   *
   * Drawers start at `drawer1` at the bottom and move along model `+Z`. Each
   * pull moves with its drawer, and `slide1` onward, the middle member of
   * its slides, half as far. Both variants expose side `push` and upper `top`
   * surfaces.
   *
   * @example
   *   const chest = AutoMovieArchetypeDrawerUnit.create(
   *     {
   *       location,
   *       kind: "chest",
   *       model: "3832-E16",
   *       drawers: 5,
   *       height: 1.2,
   *       mass: 45,
   *     },
   *   );
   *
   * @param params Unit kind, optional scene ID, sizes, count of drawers and
   *   chest slide model. Defaults to ID `storage`.
   * @param seed Numeric seed for the chest's slide model. Without it a slide
   *   left free is reported.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeDrawerUnit.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDrawerUnit.Affordance,
    AutoMovieArchetypeStorage.Dimension
  > {
    return createDrawerUnitArchetype(params, seed);
  }

  /** The storage family's sizes that a drawer unit has. */
  export type Dimension = Extract<
    AutoMovieArchetypeStorage.Dimension,
    | "boxRoom"
    | "depth"
    | "height"
    | "leaf"
    | "mass"
    | "panel"
    | "pullClearance"
    | "pullDiameter"
    | "pullLength"
    | "rearGap"
    | "reveal"
    | "slideHeight"
    | "slideLength"
    | "slideMember"
    | "slideSpace"
    | "travel"
    | "wall"
    | "width"
  >;

  /**
   * Side `push`, upper `top` and bottom-up `drawer1` onward with its `slide1`,
   * which follows it, and one carried `pull` per drawer.
   */
  export type Affordance =
    | "push"
    | "top"
    | `drawer${number}`
    | `slide${number}`
    | `pull${number}`;

  /**
   * Selects a chest's slide option or a filing cabinet's full-suspension
   * geometry.
   */
  export type IParams = IChestParams | IFilingCabinetParams;

  /**
   * Accuride 3832E choices providing 12, 14 or 16 inches of chest drawer
   * travel, or `specimen` with the author's own `travel`.
   */
  export type Slide = keyof typeof STORAGE_MODELS.chest | "specimen";

  /** Optional scene ID, count of drawers and every size of the unit. */
  export type IBaseParams = Pick<
    AutoMovieArchetypeStorage.IParams,
    "location" | "id" | "colors" | "detail" | "drawers" | Dimension
  >;

  /**
   * Builds a chest, of three drawers where the author states no other count,
   * whose slides give the travel.
   */
  export interface IChestParams extends IBaseParams {
    /** Selects the chest. */
    kind: "chest";

    /**
     * Selects the Accuride slide and its travel. Required for a chest
     * without a seed.
     */
    model?: Slide;
  }

  /**
   * Builds a filing cabinet, of four drawers where the author states no other
   * count, whose drawers come out by `travel`.
   */
  export interface IFilingCabinetParams extends IBaseParams {
    /** Selects the filing cabinet. */
    kind: "filingCabinet";
  }

  /** Lists the two kind values accepted by `create`. */
  export const KINDS: readonly IParams["kind"][] = kindsOf<IParams["kind"]>({
    chest: true,
    filingCabinet: true,
  });

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    chest: { mass: 35, height: 0.9 },
    filingCabinet: {
      mass: 50,
      width: 0.381,
      depth: 0.635,
      height: 1.3208,
      travel: 0.5969,
    },
  } as const;

  /** What a drawer unit part is made to: its kind and any size over the reference of that kind. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** A chest or a filing cabinet. Default `chest`. */
    readonly kind?: IParams["kind"];

    /** The slide of a chest, which gives its travel. Default `3832-E14`. */
    readonly model?: Exclude<Slide, "specimen">;

    /** Count of equal drawers. Default three in a chest and four in a filing cabinet. */
    readonly drawers?: number;

    /** Mass of the empty unit, kilograms. */
    readonly mass?: number;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a chest of drawers or a filing cabinet as a part whose controls, ports and sites carry
   * the names of {@link Affordance}. Its `base` port is on the floor under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareStoragePart({ kind: "chest", ...params });
  }
}
