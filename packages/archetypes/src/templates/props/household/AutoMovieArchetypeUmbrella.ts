import { UMBRELLA_MODELS } from "../../../internal/templates/umbrella/UMBRELLA_MODELS";
import { UMBRELLA_REFERENCE } from "../../../internal/templates/umbrella/UMBRELLA_REFERENCE";
import { UMBRELLA_HANDLE } from "../../../internal/templates/umbrella/UMBRELLA_HANDLE";
import { UMBRELLA_SHAFT } from "../../../internal/templates/umbrella/UMBRELLA_SHAFT";
import { UMBRELLA_BUILD } from "../../../internal/templates/umbrella/UMBRELLA_BUILD";
import { UMBRELLA_COLORS } from "../../../internal/templates/umbrella/UMBRELLA_COLORS";
import { UMBRELLA_UNITS } from "../../../internal/templates/umbrella/UMBRELLA_UNITS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareUmbrellaPart } from "../../../internal/templates/umbrella/declareUmbrellaPart";
import { AutoMovieArchetypeUmbrellaRunner } from "./AutoMovieArchetypeUmbrellaRunner";

/** Declares a stick umbrella, open or closed. */
export namespace AutoMovieArchetypeUmbrella {
  /** Estimated radius of the shaft, metres. */
  export const SHAFT: number = UMBRELLA_SHAFT;

  /** The handle's length, metres. */
  export const HANDLE: number = UMBRELLA_HANDLE;

  /** How an umbrella is built that states nothing else. */
  export const BUILD: Readonly<IBuild> = UMBRELLA_BUILD;

  /** What of an umbrella has a color of its own. */
  export type Colored = "handle" | "metal" | "rib" | "canopy";

  /** The colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = UMBRELLA_COLORS;

  /** The affordance ids. */
  export type Affordance =
    | "grip"
    | "canopy"
    | AutoMovieArchetypeUmbrellaRunner.Affordance;

  /** The free dimensions, metres unless stated. */
  export type Dimension = "length" | "canopy" | "gripDiameter" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = UMBRELLA_UNITS;

  /** How an umbrella is made, in metres unless stated. */
  export interface IBuild {
    handle: number;
    shaftRadius: number;
    ferrule: number;
    ferruleRadius: number;
    runner: number;
    runnerRadius: number;
    ribs: number;
    ribThickness: number;
    opening: number;
    stretcherAt: number;
    stretcher: number;
    stretcherRadius: number;
  }

  /** A model's read figures, by dimension. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /** The read models and the author's own specimen. */
  export type Model = "classic" | "exec" | "specimen";

  /** Each read model whole. */
  export const MODELS: Readonly<Record<Exclude<Model, "specimen">, Figures>> = UMBRELLA_MODELS;

  /** The names a caller may choose from. */
  export const CHOICES = { model: ["classic", "exec"] as const } as const;

  /** Reference handle grip diameter and resting state. */
  export const REFERENCE: Readonly<Pick<IParams, "gripDiameter" | "open">> = UMBRELLA_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Model, resting state, build, sizes and mass of an umbrella. */
  export interface IPartParams {
    readonly model?: Exclude<Model, "specimen">;
    readonly open?: boolean;
    readonly length?: PartMeasure;
    readonly canopy?: PartMeasure;
    readonly gripDiameter?: PartMeasure;
    readonly build?: Readonly<Partial<IBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /** Full parameters retained for callers that describe a specimen. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    gripDiameter: number;
    open: boolean;
    model?: Model;
    build?: Partial<IBuild>;
    colors?: Readonly<Partial<Record<Colored, string>>>;
    id?: string;
  }

  /**
   * Declare a stick umbrella upright on its handle, furled or open.
   *
   * @param params The model, how it rests and what differs from its sizes and build.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareUmbrellaPart(params);
  }
}
