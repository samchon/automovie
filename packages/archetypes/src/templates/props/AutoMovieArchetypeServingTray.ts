import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareServingTrayPart } from "../../internal/templates/servingtray/declareServingTrayPart";

/** A low tray that carries glasses and dishes. */
export namespace AutoMovieArchetypeServingTray {
  /** A read tray model or an authored specimen. */
  export type Model = "smorling" | "grilltider" | "smula" | "specimen";

  /** Outer width, depth, height and wall thickness in metres, mass in kg. */
  export type Dimension = "depth" | "height" | "wall" | "mass" | "width";

  /** The affordance ids: `inside`, end grips, `push`, and the glass socket `rest`. */
  export type Affordance = "inside" | "leftGrip" | "rightGrip" | "push" | "rest";

  /** The authored default colour. */
  export const COLOR: string = "#6b4a2f";

  /** The sizes read of each named model. */
  export type Figures = Readonly<Partial<Record<"width" | "depth" | "height", number>>>;

  /** The outside of each read tray. */
  export const MODELS: Readonly<Record<Exclude<Model, "specimen">, Figures>> = {
    smorling: { width: 0.36, depth: 0.2, height: 0.03 },
    grilltider: { width: 0.4, depth: 0.3, height: 0.02 },
    smula: { width: 0.52, depth: 0.35, height: 0.03 },
  };

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    depth: "m", height: "m", wall: "m", mass: "kg", width: "m",
  };

  /** The names a caller may choose from. */
  export const CHOICES = { model: ["smorling", "grilltider", "smula"] as const } as const;

  /** Reference wall thickness and mass in metres and kilograms. */
  export const REFERENCE: Readonly<Record<"mass" | "wall", number>> = { mass: 0.7, wall: 0.012 };

  /** Source location, model and authored sizes for the compatibility type. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    model?: Model;
    material?: AutoMovieModelMaterial;
    color?: string;
  }

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Model, sizes, matter and mass of a tray. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly model?: Exclude<Model, "specimen">;
    readonly matter?: AutoMovieModelMaterial;
    readonly kg?: number;
    readonly color?: string;
  }

  /** Declare a serving tray lying on the origin, its width along `X`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareServingTrayPart(params, MODELS, REFERENCE, COLOR);
  }
}
