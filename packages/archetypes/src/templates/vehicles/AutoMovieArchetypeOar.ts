import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareOarPart } from "../../internal/templates/oar/declareOarPart";

/** One oar in its horned lock, with sweep, lift and feather hinges. */
export namespace AutoMovieArchetypeOar {
  export type Affordance = "grip" | "tip";
  export type Dimension =
    | "oarLength" | "oarInboard" | "loom" | "lockBar" | "lockShank" | "lockRise"
    | "gripLength" | "gripDiameter" | "bladeLength" | "bladeWidth" | "bladeThickness"
    | "oarSweep" | "oarLower" | "oarRaise";
  export type Colored = "oar" | "blade" | "oarlock";
  export interface IBuild {
    readonly lockClosed?: boolean;
  }
  export const BUILD: Readonly<IBuild> = { lockClosed: false };
  export const COLORS: Readonly<Record<Colored, string>> = {
    oar: "#b08a55",
    blade: "#c0392b",
    oarlock: "#b5a26a",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    oarLength: "m", oarInboard: "m", loom: "m", lockBar: "m", lockShank: "m", lockRise: "m",
    gripLength: "m", gripDiameter: "m", bladeLength: "m", bladeWidth: "m", bladeThickness: "m",
    oarSweep: "degrees", oarLower: "degrees", oarRaise: "degrees",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    oarLength: 2.5, oarInboard: 0.7, loom: 0.044, lockBar: 0.008, lockShank: 0.012, lockRise: 0.06,
    gripLength: 0.12, gripDiameter: 0.03175, bladeLength: 0.75, bladeWidth: 0.14, bladeThickness: 0.012,
    oarSweep: 70, oarLower: 0, oarRaise: 90,
  };
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly build?: Readonly<Partial<IBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareOarPart(params, { colors: COLORS, reference: REFERENCE });
  }
}