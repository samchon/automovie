import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { TRAFFIC_CONE_CONSTANTS } from "../../internal/templates/traffic-cone/TRAFFIC_CONE_CONSTANTS";
const { TRAFFIC_CONE_MODELS, TRAFFIC_CONE_REFERENCE, TRAFFIC_CONE_UNITS } = TRAFFIC_CONE_CONSTANTS;
import { declareTrafficConePart } from "../../internal/templates/traffic-cone/declareTrafficConePart";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";

/** Declares a hollow traffic cone on its square foot. */
export namespace AutoMovieArchetypeTrafficCone {
  export type Model = keyof typeof MODELS;
  export type Colored = "cone" | "collar" | "base";
  export interface ICollar { readonly below: number; readonly height: number; }
  export const NIGHT_COLLARS: readonly ICollar[] = [
    { below: 3.5 * AutoMovieArchetypeUnits.INCH, height: 6 * AutoMovieArchetypeUnits.INCH },
    { below: 11.5 * AutoMovieArchetypeUnits.INCH, height: 4 * AutoMovieArchetypeUnits.INCH },
  ];
  export type Dimension = keyof typeof TRAFFIC_CONE_UNITS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = TRAFFIC_CONE_UNITS;
  export const MODELS = TRAFFIC_CONE_MODELS;
  export const CHOICES = { model: Object.keys(MODELS) as readonly Model[] } as const;
  export const REFERENCE = TRAFFIC_CONE_REFERENCE;
  export interface IPartParams extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly model?: Model;
    readonly source?: "published" | "specimen";
    readonly collars?: readonly ICollar[];
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTrafficConePart(params);
  }
}