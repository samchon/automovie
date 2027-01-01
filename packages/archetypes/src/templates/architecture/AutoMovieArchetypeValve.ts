import { VALVE_CHOICES } from "../../internal/templates/valve/VALVE_CHOICES";
import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { VALVE_CONSTANTS } from "../../internal/templates/valve/VALVE_CONSTANTS";
const { VALVE_COLORS, VALVE_MODELS, VALVE_REFERENCE, VALVE_UNITS } = VALVE_CONSTANTS;
import { declareValvePart } from "../../internal/templates/valve/declareValvePart";

/** A gate valve on a pipe, whose handwheel lifts the gate. */
export namespace AutoMovieArchetypeValve {
  export type Model = keyof typeof MODELS;
  export type Published = "bore" | "height" | "wheel";
  export type Dimension = keyof typeof VALVE_UNITS;
  export const MODELS = VALVE_MODELS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = VALVE_UNITS;
  export type Colored = keyof typeof VALVE_COLORS;
  export const COLORS: Readonly<Record<Colored, string>> = VALVE_COLORS;
  export const CHOICES = VALVE_CHOICES;
  export const REFERENCE = VALVE_REFERENCE;
  export interface IPartParams extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly model?: Model;
    readonly source?: "published" | "specimen";
    readonly spokes?: number;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareValvePart(params);
  }
}
