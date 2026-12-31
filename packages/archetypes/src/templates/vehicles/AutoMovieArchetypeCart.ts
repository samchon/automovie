import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareAnyCartPart } from "../../internal/templates/transport/part-templates/land/declareAnyCartPart";
import * as CartSupport from "../../internal/templates/transport/support/AutoMovieArchetypeCart";

/** Wheeled load carriers, pushed by hand or drawn. */
export namespace AutoMovieArchetypeCart {
  export type Kind = CartSupport.AutoMovieArchetypeCart.Kind;
  export type Model = CartSupport.AutoMovieArchetypeCart.Model;
  export type Castor = CartSupport.AutoMovieArchetypeCart.Castor;
  export type Shaft = CartSupport.AutoMovieArchetypeCart.Shaft;
  export type Affordance = CartSupport.AutoMovieArchetypeCart.Affordance;
  export type Dimension = CartSupport.AutoMovieArchetypeCart.Dimension;
  export type AnimalDimension = CartSupport.AutoMovieArchetypeCart.AnimalDimension;
  export type WheelDimension = CartSupport.AutoMovieArchetypeCart.WheelDimension;
  export type Colored = CartSupport.AutoMovieArchetypeCart.Colored;
  export type OpenBody = CartSupport.AutoMovieArchetypeCart.OpenBody;
  export type Draught = CartSupport.AutoMovieArchetypeCart.Draught;
  export type Traits = CartSupport.AutoMovieArchetypeCart.Traits;
  export type IHood = CartSupport.AutoMovieArchetypeCart.IHood;
  export type IAnimal = CartSupport.AutoMovieArchetypeCart.IAnimal;
  export type IFittings = CartSupport.AutoMovieArchetypeCart.IFittings;
  export type IRestsEntry = CartSupport.AutoMovieArchetypeCart.IRestsEntry;
  export type PartSizes = CartSupport.AutoMovieArchetypeCart.PartSizes;
  export type IPartFittings = CartSupport.AutoMovieArchetypeCart.IPartFittings;
  export type INamedPartParams = CartSupport.AutoMovieArchetypeCart.INamedPartParams;
  export type IHorseCartPartParams = CartSupport.AutoMovieArchetypeCart.IHorseCartPartParams;
  export type IRickshawPartParams = CartSupport.AutoMovieArchetypeCart.IRickshawPartParams;
  export type IChariotPartParams = CartSupport.AutoMovieArchetypeCart.IChariotPartParams;
  export type ICarriagePartParams = CartSupport.AutoMovieArchetypeCart.ICarriagePartParams;
  export type IUnlistedPartParams = CartSupport.AutoMovieArchetypeCart.IUnlistedPartParams;
  export type IOwnPartParams = CartSupport.AutoMovieArchetypeCart.IOwnPartParams;
  export type IPartParams = CartSupport.AutoMovieArchetypeCart.IPartParams;

  export const KINDS: readonly Kind[] = CartSupport.AutoMovieArchetypeCart.KINDS;
  export const NAMES: Readonly<Record<Kind, string>> = CartSupport.AutoMovieArchetypeCart.NAMES;
  export const RESTS: Readonly<Record<Kind, IRestsEntry>> = CartSupport.AutoMovieArchetypeCart.RESTS;
  export const MODELS = CartSupport.AutoMovieArchetypeCart.MODELS;
  export const GRIP: number = CartSupport.AutoMovieArchetypeCart.GRIP;
  export const LINES: number = CartSupport.AutoMovieArchetypeCart.LINES;
  export const LINE: number = CartSupport.AutoMovieArchetypeCart.LINE;
  export const RICKSHAW_SEAT_WIDTH: number = CartSupport.AutoMovieArchetypeCart.RICKSHAW_SEAT_WIDTH;
  export const RICKSHAW_FOOTBOARD: number = CartSupport.AutoMovieArchetypeCart.RICKSHAW_FOOTBOARD;
  export const SHAFT_RADIUS: number = CartSupport.AutoMovieArchetypeCart.SHAFT_RADIUS;
  export const BOARD: number = CartSupport.AutoMovieArchetypeCart.BOARD;
  export const COLORS: Readonly<Record<Colored, string>> = CartSupport.AutoMovieArchetypeCart.COLORS;
  export const LIMBER = CartSupport.AutoMovieArchetypeCart.LIMBER;
  export const WAGON = CartSupport.AutoMovieArchetypeCart.WAGON;
  export const CARRIAGE = CartSupport.AutoMovieArchetypeCart.CARRIAGE;
  export const AFFORDANCES: readonly Affordance[] = CartSupport.AutoMovieArchetypeCart.AFFORDANCES;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = CartSupport.AutoMovieArchetypeCart.UNITS;
  export const SOURCES: typeof CartSupport.AutoMovieArchetypeCart.SOURCES = CartSupport.AutoMovieArchetypeCart.SOURCES;
  export const BANDS: typeof CartSupport.AutoMovieArchetypeCart.BANDS = CartSupport.AutoMovieArchetypeCart.BANDS;
  export const CHOICES: typeof CartSupport.AutoMovieArchetypeCart.CHOICES = CartSupport.AutoMovieArchetypeCart.CHOICES;

  /**
   * Declare a wheeled carrier (`trolley`, `wheelbarrow`, `cart`, `rickshaw`, `chariot`, `limber`,
   * `wagon`, `carriage`, or `own`) as a part.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareAnyCartPart(params);
  }
}
