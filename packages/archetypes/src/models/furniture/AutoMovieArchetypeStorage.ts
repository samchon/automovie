import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { declareStoragePart } from "../../internal/part-templates/furniture/declareStoragePart";
import { STORAGE_FORMS } from "../../internal/storage-mechanisms/STORAGE_FORMS";
import type { STORAGE_MODELS } from "../../internal/storage-mechanisms/STORAGE_MODELS";
import { STORAGE_REFERENCE } from "../../internal/storage-mechanisms/STORAGE_REFERENCE";
import { STORAGE_UNITS } from "../../internal/storage-mechanisms/STORAGE_UNITS";
import { createStorageArchetype } from "../../internal/storage-mechanisms/createStorageArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeBookcase } from "./AutoMovieArchetypeBookcase";
import { AutoMovieArchetypeDrawerUnit } from "./AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeHingedCabinet } from "./AutoMovieArchetypeHingedCabinet";

/**
 * Declares furniture to store things in, by its name or by parts that an author
 * states, such as a cupboard with one door on a base board.
 */
export namespace AutoMovieArchetypeStorage {
  /**
   * Declare a wardrobe, chest, filing cabinet, locker or bookcase, or a piece of
   * storage of the author's own parts.
   *
   * Every piece has `push` and `top` in the model's floor-based frame.
   *
   * @example
   *   const cabinet = AutoMovieArchetypeStorage.create({
   *     location,
   *     kind: "locker",
   *     model: "12x18",
   *     mass: 35,
   *   });
   *
   * @example
   *   // A cupboard with one door on a base board has no name here.
   *   const cupboard = AutoMovieArchetypeStorage.create({
   *     location,
   *     form: {
   *       ...AutoMovieArchetypeStorage.FORMS.bookcase,
   *       name: "cupboard",
   *       front: "doors",
   *       hinges: "left",
   *       shelves: 2,
   *     },
   *     ...AutoMovieArchetypeStorage.REFERENCE.wardrobe,
   *     width: 0.5,
   *     height: 1.2,
   *     plinth: 0.08,
   *     pullHeight: 0.8,
   *     swing: 110,
   *     mass: 28,
   *   });
   *
   * @param params The kind or the parts, optional scene ID and the applicable sizes, count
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

  /** The family that builds each named kind. */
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
   * The `create` of the family that builds each named kind, which takes that
   * family's params.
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

  /** The parts and the look of each named kind, to state another piece from. */
  export const FORMS: Readonly<IForms> = STORAGE_FORMS;

  /** The form of each named kind. */
  export interface IForms {
    /** Two doors before an empty case. */
    wardrobe: Readonly<IDoorForm>;

    /** Wooden drawers. */
    chest: Readonly<IDrawerForm>;

    /** Steel drawers. */
    filingCabinet: Readonly<IDrawerForm>;

    /** One door before a hat shelf, on legs. */
    locker: Readonly<IDoorForm>;

    /** Shelves over a base board, open to the front. */
    bookcase: Readonly<IOpenForm>;
  }

  /**
   * What a piece of storage is by its parts. Its sizes, limits, contacts and
   * joints follow from them, whether or not it has a name among the kinds.
   */
  export type IForm = IOpenForm | IDoorForm | IDrawerForm;

  /** A case that is open toward `+Z`. */
  export interface IOpenForm extends ICaseForm {
    /** Nothing closes it. */
    front: "open";

    /** What stands in it. */
    shelves: Shelves;
  }

  /** A case behind doors, which cover its whole front. */
  export interface IDoorForm extends ICaseForm {
    /** Doors close it. */
    front: "doors";

    /**
     * The side a single door hangs on, `left` on `+X` and `right` on `-X`, or
     * `both` for two that meet at the middle.
     */
    hinges: "left" | "right" | "both";

    /** What stands behind them. */
    shelves: Shelves;
  }

  /** A case of drawers, which share its whole front. */
  export interface IDrawerForm extends ICaseForm {
    /** Drawers fill it. */
    front: "drawers";

    /** How many there are until `drawers` states another count. */
    drawers: number;
  }

  /**
   * What stands in a case: `hat` for one shelf at `shelfHeight`, or a count of
   * shelves in equal bays until `shelves` states another; 0 for none. The lowest
   * of them lies on a `plinth`; over a case's own bottom they stand between it
   * and the roof.
   */
  export type Shelves = number | "hat";

  /**
   * The parts that have a color of their own:
   *
   * - `case`: the sides, back, bottom, roof, shelves, base board and legs.
   * - `front`: the doors, or the drawers' fronts.
   * - `lining`: the drawers' boxes.
   * - `slides`: the members the drawers run on.
   * - `pulls`: every pull with its feet.
   */
  export type Colored = "case" | "front" | "lining" | "slides" | "pulls";

  interface ICaseForm {
    /** What it is called, which is the model's name. */
    name: string;

    /**
     * What the case stands on: its sides and bottom flat on the `floor`, its
     * sides with a base board between them, the `plinth`, or four `legs`.
     */
    base: "floor" | "plinth" | "legs";

    /** What its boards are, which gives their surface and their sound. */
    matter: "wood" | "steel";

    /** The color of each part. */
    colors: Readonly<Record<Colored, string>>;
  }

  /** The named kinds that `create` accepts. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    wardrobe: true,
    chest: true,
    filingCabinet: true,
    locker: true,
    bookcase: true,
  });

  /**
   * The contact names of all pieces of storage.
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
   * The catalogue choices of each named kind.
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
    wardrobe: keyof typeof STORAGE_MODELS.wardrobe | "specimen";

    /** The chest catalogue models, which set its 3832E drawer slide length. */
    chest: keyof typeof STORAGE_MODELS.chest | "specimen";

    /** None: a filing cabinet states its own travel. */
    filingCabinet: never;

    /** The Lyon locker body width by depth, in inches. */
    locker: keyof typeof STORAGE_MODELS.locker | "specimen";

    /** None: a bookcase states its own sizes. */
    bookcase: never;
  }

  /**
   * A named kind or the author's own parts, with the sizes the author states.
   *
   * A size of a part that the piece does not have is reported. Supply the model name for
   * catalogue-owned figures such as drawer travel on a chest or locker width and
   * depth.
   */
  export type IParams =
    | {
        [K in Kind]: IKindParams<K>;
      }[Kind]
    | IFormedParams;

  /**
   * A piece of storage by its own parts. It has no reference sizes, so each size
   * its parts need is stated, or taken from {@link REFERENCE} by its author.
   */
  export interface IFormedParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** The parts it has. */
    form: Readonly<IForm>;

    /** Never present: the parts are stated instead. */
    kind?: never;

    /** Never present: only a named kind has a catalogue. */
    model?: never;

    /** Count of drawers in place of that of the form. */
    drawers?: number;

    /** Count of equal shelves in place of that of the form. */
    shelves?: number;

    /** What differs from the colors of its form, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Scene object ID for the generated model. Defaults to `storage`. */
    id?: string;
  }

  /** One kind's recipe, offering only the catalogue names that kind reads. */
  export interface IKindParams<K extends Kind>
    extends Partial<Record<Dimension, number>>, AutoMovieArchetypeDetail.IOptions {
    readonly location?: IAutoMovieCompilerLocation;
    /** Chooses the parts, the catalogue and the sizes that apply. */
    kind: K;

    /** Never present: the kind states the parts. */
    form?: never;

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

    /** What differs from the colors of its form, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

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

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /**
   * What a part of storage is made to: its kind or its own parts, and any size over the reference
   * of its kind.
   */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** The named kind. Default `bookcase`. */
    readonly kind?: Kind;

    /**
     * The parts of a piece without a name, in place of `kind`. Its open sizes are those of a chest
     * with drawers, of a bookcase without a front, of a locker with doors on legs and of a wardrobe
     * with doors on anything else.
     */
    readonly form?: Readonly<IForm>;

    /**
     * A wardrobe's hinge, a chest's slide or a locker's width by depth. Absent, it is the middle
     * one of its catalogue.
     */
    readonly model?: Exclude<Model, "specimen">;

    /** Count of drawers in place of that of the form. */
    readonly drawers?: number;

    /** Count of equal shelves in place of that of the form. */
    readonly shelves?: number;

    /** Mass of the empty unit, kilograms. */
    readonly mass?: number;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a piece of storage as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the floor under its middle.
   *
   * @example
   *   const cupboard = AutoMovieArchetypeStorage.part({
   *     form: { ...AutoMovieArchetypeStorage.FORMS.wardrobe, name: "cupboard", hinges: "left", shelves: 2 },
   *     width: 0.5,
   *     height: 1.2,
   *   });
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareStoragePart(params);
  }
}
