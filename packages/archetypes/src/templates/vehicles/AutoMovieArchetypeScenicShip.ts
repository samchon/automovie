import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import { declareScenicShipPart } from "../../internal/templates/scenicShip/declareScenicShipPart";

/** A scenic historical ship with oars, square sails or a wheelhouse. */
export namespace AutoMovieArchetypeScenicShip {
  export type Kind = "oared" | "squareSail" | "wheelhouse";
  export type Affordance = "top" | "boarding" | "helm" | "rudder" | `${string}Sweep`;
  export type Dimension = "length" | "beam" | "draft" | "freeboard" | "mass" | "mastHeight";
  export type Colored = "hull" | "deck" | "sail" | "trim";
  export const COLORS: Readonly<Record<Colored, string>> = {
    hull: "#5b3a24", deck: "#c69b63", sail: "#efe9d8", trim: "#3a2a1c",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", beam: "m", draft: "m", freeboard: "m", mass: "kg", mastHeight: "m",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 30, beam: 7, draft: 1.5, freeboard: 1.5, mass: 20000, mastHeight: 12,
  };
  export interface IPartParams extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly kind?: Kind;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareScenicShipPart(params, { colors: COLORS, reference: REFERENCE });
  }
}