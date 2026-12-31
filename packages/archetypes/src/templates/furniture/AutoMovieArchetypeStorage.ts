import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { STORAGE_FORMS } from "../../internal/templates/storage/STORAGE_FORMS";
import { STORAGE_MODELS } from "../../internal/templates/storage/STORAGE_MODELS";
import { STORAGE_REFERENCE } from "../../internal/templates/storage/STORAGE_REFERENCE";
import { STORAGE_UNITS } from "../../internal/templates/storage/STORAGE_UNITS";
import { declareStoragePart } from "../../internal/templates/storage/declareStoragePart";

/**
 * Declares furniture to store things in, by its named kind or by authored parts.
 */
export namespace AutoMovieArchetypeStorage {
  /** Named storage kinds and their forms. */
  export type Kind =
    | "wardrobe"
    | "chest"
    | "filingCabinet"
    | "locker"
    | "bookcase";

  /** Units and dimensions reported by storage templates. */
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

  /** Contact and moving part names exposed by storage templates. */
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

  /** Parts with an authored color. */
  export type Colored = "case" | "front" | "lining" | "slides" | "pulls";

  /** Parts of a piece of storage, by its front and base. */
  export type IForm = IOpenForm | IDoorForm | IDrawerForm;

  /** Named forms of each storage kind. */
  export interface IForms {
    readonly wardrobe: Readonly<IDoorForm>;
    readonly chest: Readonly<IDrawerForm>;
    readonly filingCabinet: Readonly<IDrawerForm>;
    readonly locker: Readonly<IDoorForm>;
    readonly bookcase: Readonly<IOpenForm>;
  }

  /** An open case toward `+Z`. */
  export interface IOpenForm extends ICaseForm {
    readonly front: "open";
    readonly shelves: Shelves;
  }

  /** A case behind one or two doors. */
  export interface IDoorForm extends ICaseForm {
    readonly front: "doors";
    readonly hinges: "left" | "right" | "both";
    readonly shelves: Shelves;
  }

  /** A case of sliding drawers. */
  export interface IDrawerForm extends ICaseForm {
    readonly front: "drawers";
    readonly drawers: number;
  }

  /** Shelf count or the single hat shelf. */
  export type Shelves = number | "hat";

  interface ICaseForm {
    readonly name: string;
    readonly base: "floor" | "plinth" | "legs";
    readonly matter: "wood" | "steel";
    readonly colors: Readonly<Record<Colored, string>>;
  }

  /** Catalogue choices of each named storage kind. */
  export interface IKindModels {
    readonly wardrobe: keyof typeof STORAGE_MODELS.wardrobe | "specimen";
    readonly chest: keyof typeof STORAGE_MODELS.chest | "specimen";
    readonly filingCabinet: never;
    readonly locker: keyof typeof STORAGE_MODELS.locker | "specimen";
    readonly bookcase: never;
  }

  /** Catalogue names across all storage kinds. */
  export type Model = IKindModels[Kind];

  /** Common named kinds. */
  export const KINDS: readonly Kind[] = [
    "wardrobe",
    "chest",
    "filingCabinet",
    "locker",
    "bookcase",
  ];

  /** Discrete choices published by storage templates. */
  export const CHOICES = { kind: KINDS } as const;

  /** Named kind forms. */
  export const FORMS: Readonly<IForms> = STORAGE_FORMS;

  /** Manufacturer catalogue choices for wardrobe hinges, chest slides and locker bodies. */
  export const MODELS = STORAGE_MODELS;

  /** Reference sizes by kind. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = STORAGE_REFERENCE;

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = STORAGE_UNITS;

  /** Bindable sizes accepted by parts, each in its dimension's unit. */
  export interface ISizeParams
    extends Readonly<
      Partial<
        Record<
          Exclude<Dimension, "mass">,
          IAutoMovieModelDeclaration.IBind<number, string>
        >
      >
    > {
    readonly mass?: number;
  }

  /** Typed part parameters for a named kind or authored form. */
  export interface IPartParams extends ISizeParams {
    readonly kind?: Kind;
    readonly form?: Readonly<IForm>;
    readonly model?: Exclude<Model, "specimen">;
    readonly drawers?: number;
    readonly shelves?: number;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a piece of storage as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the floor under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareStoragePart(params);
  }
}
