import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import {
  BOAT_AFFORDANCES,
  BOAT_BANDS,
  BOAT_CANOE,
  BOAT_COLORS,
  BOAT_KINDS,
  BOAT_LAUNCH,
  BOAT_MODELS,
  BOAT_REFERENCE,
  BOAT_ROWBOAT,
  BOAT_SIZES,
  BOAT_UNITS,
} from "../../internal/templates/boat/boatConstants";
import { declareBoatPart } from "../../internal/templates/boat/declareBoatPart";
import type {
  BoatAffordance,
  BoatCanoeModel,
  BoatColored,
  BoatDimension,
  BoatKind,
  BoatLayup,
  BoatModel,
  BoatOarPart,
  BoatPartDimension,
  BoatRowboatModel,
  IBoatCanoe,
  IBoatForm,
  IBoatLaunch,
  IBoatRowboat,
  IBoatSizes,
} from "../../internal/templates/boat/types";

/** Declares an open boat floating at its waterline with its bow toward +Z. */
export namespace AutoMovieArchetypeBoat {
  export type Kind = BoatKind;
  export type Model = BoatModel;
  export type RowboatModel = BoatRowboatModel;
  export type CanoeModel = BoatCanoeModel;
  export type Layup = BoatLayup;
  export type IForm = IBoatForm;
  export type Affordance = BoatAffordance;
  export type OarPart = BoatOarPart;
  export type Dimension = BoatDimension;
  export type PartDimension = BoatPartDimension;
  export type Colored = BoatColored;
  export type ISizes = IBoatSizes;
  export type IRowboat = IBoatRowboat;
  export type ICanoe = IBoatCanoe;
  export type ILaunch = IBoatLaunch;

  export const KINDS: readonly Kind[] = BOAT_KINDS;
  export const MODELS = BOAT_MODELS;
  export const RAIL = 0.04;
  export const THWART = 0.23;
  export const TRANSOM = 0.6;
  export const SIZES: Readonly<ISizes> = BOAT_SIZES;
  export const LOCK = 0.06;
  export const ROWBOAT: Readonly<IRowboat> = BOAT_ROWBOAT;
  export const CANOE: Readonly<ICanoe> = BOAT_CANOE;
  export const LAUNCH: Readonly<ILaunch> = BOAT_LAUNCH;
  export const AFFORDANCES: readonly Affordance[] = BOAT_AFFORDANCES;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = BOAT_UNITS;
  export const COLORS: Readonly<Record<Colored, string>> = BOAT_COLORS;
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = BOAT_BANDS;
  export const REFERENCE: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>> = BOAT_REFERENCE;
  export const CHOICES = { kind: KINDS } as const;

  export interface ISharedPartParams
    extends Readonly<Partial<Record<PartDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly measurements?: {
      readonly whitehall17?: { readonly draft?: number };
    };
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export interface IRowedPartParams extends ISharedPartParams {
    readonly oars?: "fitted" | "none";
  }
  export interface ISweptPartParams extends IRowedPartParams {
    readonly thwarts?: number;
  }
  export interface IRowboatPartParams extends IRowedPartParams {
    readonly kind: "rowboat";
    readonly model?: RowboatModel | "specimen";
  }
  export interface ICanoePartParams extends ISharedPartParams {
    readonly kind: "canoe";
    readonly model?: CanoeModel | "specimen";
    readonly layup?: Layup;
  }
  export interface ILaunchPartParams extends ISweptPartParams {
    readonly kind: "launch";
  }
  export interface IOwnPartParams extends ISweptPartParams {
    readonly kind: "own";
    readonly name?: string;
    readonly form: IForm;
  }
  export type INamedParams = IRowboatPartParams | ICanoePartParams | ILaunchPartParams;
  export type IPartParams = INamedParams | IOwnPartParams;

  /** Declare an open boat floating at its waterline with its bow toward local `+Z`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBoatPart(params);
  }
}
