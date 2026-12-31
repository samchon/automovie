import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import {
  CABLE_CAR_BUILD,
  CABLE_CAR_COLORS,
  CABLE_CAR_REFERENCE,
  CABLE_CAR_UNITS,
  declareCableCarPart,
  type CableCarColored,
  type CableCarDimension,
  type ICableCarBuild,
} from "../../internal/templates/cableCar/declareCableCarPart";

/** A suspended cabin that swings under its cable grip with opposing benches and coupled sliding doors. */
export namespace AutoMovieArchetypeCableCar {
  export type Affordance = "hanger" | "frontDoor" | "rearDoor" | "inside" | "frontSeat" | "rearSeat";
  export type Dimension = CableCarDimension;
  export type Colored = CableCarColored;
  export type IBuild = ICableCarBuild;

  export const BUILD: Readonly<IBuild> = CABLE_CAR_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = CABLE_CAR_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = CABLE_CAR_UNITS;
  export const REFERENCE: Readonly<Record<Dimension, number>> = CABLE_CAR_REFERENCE;

  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly build?: Readonly<Partial<IBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCableCarPart(params);
  }
}
