import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { STORAGE_REFERENCE } from "../../internal/storage-mechanisms/STORAGE_REFERENCE";
import { STORAGE_UNITS } from "../../internal/storage-mechanisms/STORAGE_UNITS";
import { createStorageArchetype } from "../../internal/storage-mechanisms/createStorageArchetype";
import { AutoMovieArchetypeBookcase } from "./AutoMovieArchetypeBookcase";
import { AutoMovieArchetypeDrawerUnit } from "./AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeHingedCabinet } from "./AutoMovieArchetypeHingedCabinet";

/** Replays saved storage selectors through the named furniture producers. */
export namespace AutoMovieArchetypeStorage {
  /**
   * Replay a saved wardrobe, chest, filing cabinet, locker or bookcase.
   *
   * The selected producer uses the same draw namespace as the saved recipe. All
   * variants expose `push` and `top` in the model's floor-based frame.
   *
   * @example
   *   const cabinet = AutoMovieArchetypeStorage.create({
   *     location,
   *     kind: "locker",
   *     model: "12x18",
   *     mass: 35,
   *   });
   *
   * @param params Saved kind, optional scene ID and the applicable sizes, count
   *   and catalogue choice. Defaults to ID `storage`.
   * @param seed Numeric seed for the catalogue choice. Without it a choice left
   *   free is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeStorage.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStorage.Affordance,
    AutoMovieArchetypeStorage.Dimension
  > {
    return createStorageArchetype(params, seed);
  }

  /** Maps each saved kind to its current authoring factory. */
  export interface IProducers {
    /** The hinged factory accepting the `wardrobe` options. */
    wardrobe: (
      params: AutoMovieArchetypeHingedCabinet.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeHingedCabinet.Affordance,
      AutoMovieArchetypeStorage.Dimension
    >;

    /** The drawer factory accepting the `chest` options. */
    chest: (
      params: AutoMovieArchetypeDrawerUnit.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeDrawerUnit.Affordance,
      AutoMovieArchetypeStorage.Dimension
    >;

    /** The drawer factory accepting the `filingCabinet` options. */
    filingCabinet: (
      params: AutoMovieArchetypeDrawerUnit.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeDrawerUnit.Affordance,
      AutoMovieArchetypeStorage.Dimension
    >;

    /** The hinged factory accepting the `locker` options. */
    locker: (
      params: AutoMovieArchetypeHingedCabinet.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeHingedCabinet.Affordance,
      AutoMovieArchetypeStorage.Dimension
    >;

    /** The open bookcase factory with optional body and mass settings. */
    bookcase: (
      params: AutoMovieArchetypeBookcase.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeBookcase.Affordance,
      AutoMovieArchetypeStorage.Dimension
    >;
  }

  /**
   * Maps each saved kind to the existing named producer function. Call the
   * selected factory with that producer's params.
   */
  export const PRODUCERS: Readonly<IProducers> = {
    get wardrobe(): IProducers["wardrobe"] {
      return AutoMovieArchetypeHingedCabinet.create;
    },
    get chest(): IProducers["chest"] {
      return AutoMovieArchetypeDrawerUnit.create;
    },
    get filingCabinet(): IProducers["filingCabinet"] {
      return AutoMovieArchetypeDrawerUnit.create;
    },
    get locker(): IProducers["locker"] {
      return AutoMovieArchetypeHingedCabinet.create;
    },
    get bookcase(): IProducers["bookcase"] {
      return AutoMovieArchetypeBookcase.create;
    },
  };

  /**
   * The kinds of storage, each built by its own producer:
   *
   * - `wardrobe`: a two-door wardrobe, `AutoMovieArchetypeHingedCabinet`.
   * - `chest`: a chest of drawers, `AutoMovieArchetypeDrawerUnit`.
   * - `filingCabinet`: a filing cabinet, `AutoMovieArchetypeDrawerUnit`.
   * - `locker`: a single-tier steel locker, `AutoMovieArchetypeHingedCabinet`.
   * - `bookcase`: an open bookcase, `AutoMovieArchetypeBookcase`.
   */
  export type Kind =
    | "wardrobe"
    | "chest"
    | "filingCabinet"
    | "locker"
    | "bookcase";

  /** Lists the saved kind values accepted by `create`. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    wardrobe: true,
    chest: true,
    filingCabinet: true,
    locker: true,
    bookcase: true,
  });

  /**
   * Contact names used across all saved storage kinds.
   *
   * All kinds expose the `+X` side `push` surface and the upper `top` surface.
   * Wardrobes expose `leftDoor` on the `+X` hinge edge, `rightDoor` on the `-X`
   * edge and their carried `leftPull` and `rightPull` grips. Chests and filing
   * cabinets expose a drawer, its slide and its pull per bay. Drawer IDs start
   * at `drawer1` from the bottom and travel along model `+Z`. Locker `door`
   * hinges at the `-X` edge and carries `doorPull`. A bookcase has `shelf1`
   * onward from the bottom. Locker `shelf1` is its hat shelf. Shelf contacts are
   * `stack-top` surfaces.
   */
  export type Affordance =
    | "push"
    | "top"
    | "leftDoor"
    | "rightDoor"
    | "leftPull"
    | "rightPull"
    | "door"
    | "doorPull"
    | `drawer${number}`
    | `slide${number}`
    | `pull${number}`
    | `shelf${number}`;

  /**
   * Dimension names reported by the selected storage kind.
   *
   * - `width`, `height`, `depth`: model X, Y and Z in metres. A locker's
   *   `height` is its body's, without its legs.
   * - `panel`: the thickness of the case's boards and shelves.
   * - `leaf`: the thickness of a door or a drawer's front.
   * - `plinth`: a bookcase's base board under its lowest shelf.
   * - `legs`, `legWidth`: a locker's legs.
   * - `shelfHeight`: a locker's hat shelf over its bottom.
   * - `pullHeight`, `pullInset`: a door's pull over the floor and from the door's
   *   free edge.
   * - `pullLength`, `pullDiameter`, `pullClearance`: every pull's bar and its room
   *   before the face.
   * - `swing`: how far a door opens, degrees.
   * - `travel`: how far a drawer comes out.
   * - `slideLength`: each slide member, as long as the travel where the case has
   *   room for it and the author states no other.
   * - `slideSpace`, `slideHeight`, `slideMember`: the room beside a drawer for its
   *   slide, the slide's height and each member's thickness.
   * - `wall`: the thickness of a drawer's bottom and walls.
   * - `reveal`: a front's distance from the edge of its bay.
   * - `boxRoom`: a drawer's distance from the top and the bottom of its bay.
   * - `rearGap`: a shut drawer's distance from the back.
   * - `mass`: the empty unit, kilograms.
   */
  export type Dimension =
    | "width"
    | "height"
    | "depth"
    | "panel"
    | "leaf"
    | "plinth"
    | "legs"
    | "legWidth"
    | "shelfHeight"
    | "pullHeight"
    | "pullInset"
    | "pullLength"
    | "pullDiameter"
    | "pullClearance"
    | "swing"
    | "travel"
    | "slideLength"
    | "slideSpace"
    | "slideHeight"
    | "slideMember"
    | "wall"
    | "reveal"
    | "boxRoom"
    | "rearGap"
    | "mass";

  /**
   * Gives the unit for each dimension in the references, catalogue figures and
   * provenance.
   */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    STORAGE_UNITS;

  /**
   * Catalogue choices by saved storage kind.
   *
   * Wardrobes select a Blum CLIP top hinge angle. Chests select an Accuride
   * 3832E drawer slide length. Lockers select a Lyon body width and depth in
   * inches. A `specimen` of these three states the same figures itself. Filing
   * cabinets and bookcases have no catalogue.
   */
  export type Model = IKindModels[Kind];

  /**
   * The catalogue names each kind selects from, `never` for a kind without a
   * catalogue.
   */
  export interface IKindModels {
    /** The wardrobe catalogue models. */
    wardrobe: "CLIP top 95" | "CLIP top 110" | "specimen";

    /** The chest catalogue models, which set its 3832E drawer slide length. */
    chest: "3832-E12" | "3832-E14" | "3832-E16" | "specimen";

    /** None: a filing cabinet states its own travel. */
    filingCabinet: never;

    /** The Lyon locker body width by depth, in inches. */
    locker:
      | "12x12"
      | "12x15"
      | "12x18"
      | "15x18"
      | "18x18"
      | "18x21"
      | "specimen";

    /** None: a bookcase states its own sizes. */
    bookcase: never;
  }

  /**
   * Saved storage recipe with the kind and what its author states.
   *
   * A size another kind has is reported. Supply the model name for
   * catalogue-owned figures such as drawer travel on a chest or locker width and
   * depth.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's recipe, offering only the catalogue names that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    readonly location?: IAutoMovieCompilerLocation;
    /** Chooses the saved construction, catalogue and applicable dimensions. */
    kind: K;

    /**
     * Selects a wardrobe hinge, a chest slide or a locker width by depth. When
     * omitted, the seed selects one of that kind's models. Without a seed it
     * is required.
     */
    model?: IKindModels[K];

    /**
     * Equal drawers of a chest or a filing cabinet, three and four where the
     * author states none.
     */
    drawers?: K extends "chest" | "filingCabinet" ? number : never;

    /**
     * Shelves of a bookcase, the one on the base board counted.
     *
     * @default 5
     */
    shelves?: K extends "bookcase" ? number : never;

    /** Scene object ID for the generated model. Defaults to `storage`. */
    id?: string;
  }

  /**
   * The sizes each kind has until its author states others. Catalogue-owned
   * figures come from the selected model, and every mass, a wardrobe's and a
   * chest's height are the author's.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = STORAGE_REFERENCE;
}
