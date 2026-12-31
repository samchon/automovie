import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareLugWrenchPart } from "../../internal/templates/lugWrench/declareLugWrenchPart";

/** The socket wrench that turns a wheel's fastener. */
export namespace AutoMovieArchetypeLugWrench {
  export type Affordance = "drive" | "grip";
  export type Dimension =
    | "fastenerHead" | "fastenerRadius" | "socketOuterRadius" | "socketClearance"
    | "socketBack" | "extensionRadius" | "barRadius" | "barLength" | "barStandoff"
    | "gripPlace" | "gripLength" | "width" | "pilotLength" | "clampThickness" | "mass";
  export type Colored = "socket" | "extension" | "bar";
  export const COLORS: Readonly<Record<Colored, string>> = {
    socket: "#8a939c",
    extension: "#a0a8b1",
    bar: "#455261",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    fastenerHead: "m", fastenerRadius: "m", socketOuterRadius: "m", socketClearance: "m",
    socketBack: "m", extensionRadius: "m", barRadius: "m", barLength: "m", barStandoff: "m",
    gripPlace: "m", gripLength: "m", width: "m", pilotLength: "m", clampThickness: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    fastenerHead: 0.023, fastenerRadius: 0.024, socketOuterRadius: 0.033, socketClearance: 0.001,
    socketBack: 0.008, extensionRadius: 0.011, barRadius: 0.013, barLength: 0.25,
    barStandoff: 0.045, gripPlace: 0.185, gripLength: 0.095, width: 0.19,
    pilotLength: 0.025, clampThickness: 0.011, mass: 1.5,
  };
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLugWrenchPart(params, { colors: COLORS, reference: REFERENCE });
  }
}